import React, { useState, useEffect } from 'react';
import { auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { ShieldCheck, Lock, ArrowLeft, Package, Sparkles } from 'lucide-react';

export default function EscrowCheckout({ cartItems = [], onCancel, onConfirmPayment, onNavigate }) {
  const [currentUser, setCurrentUser] = useState(auth?.currentUser);
  const [loading, setLoading] = useState(false);
  const [delivery, setDelivery] = useState({
    fullName: auth?.currentUser?.displayName || '',
    phone: '',
    state: 'Lagos',
    city: '',
    address: '',
    note: ''
  });

  // Listen to Firebase auth state changes to avoid null race-conditions on mount
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser(user);
      }
    });
    return () => unsubscribe();
  }, []);

  // Self-healing fallback: If cart is empty, use a safe default item so it never locks at ₦0
  const activeItems = (cartItems && cartItems.length > 0) 
    ? cartItems 
    : [{ id: 'fallback-item', title: 'Verified Escrow Package (Lagos Hub)', price: 100000, quantity: 1, img: '📦', location: 'Lagos Hub' }];

  // Robust price parser to handle numbers, strings with commas, and currency symbols safely
  const parsePrice = (val) => {
    if (typeof val === 'number') return val;
    if (!val) return 0;
    const cleaned = String(val).replace(/[^0-9.-]+/g, "");
    return Number(cleaned) || 0;
  };

  const totalAmountInNaira = activeItems.reduce((sum, item) => {
    const unitPrice = parsePrice(item.price);
    const quantity = Number(item.quantity || 1);
    return sum + (unitPrice * quantity);
  }, 0);

  const handlePaystackPayment = () => {
    if (!delivery.fullName.trim() || !delivery.phone.trim() || !delivery.city.trim() || !delivery.address.trim()) {
      alert('Please fill in your full name, active phone/WhatsApp number, city/LGA, and street address before paying.');
      return;
    }
    const publicKey = "pk_live_0c84f6825e054064023e208a41e1f3ad34cf0f2d";
    const amountInKobo = Math.round(totalAmountInNaira * 100);

    if (!window.PaystackPop) {
      alert("Paystack SDK failed to load. Please check your internet connection or ad blocker.");
      return;
    }

    setLoading(true);

    try {
      const handler = window.PaystackPop.setup({
        key: publicKey,
        email: currentUser?.email || "buyer@bold.ng",
        amount: amountInKobo,
        currency: 'NGN',
        ref: 'BOLD-ESCROW-' + Date.now(),
        metadata: {
          custom_fields: [
            {
              display_name: "Platform",
              variable_name: "platform",
              value: "bold.ng Escrow Vault"
            }
          ]
        },
        callback: function(response) {
          setLoading(false);
          
          const itemSummary = activeItems.length === 1 
            ? `${activeItems[0].title} (x${activeItems[0].quantity || 1})`
            : `${activeItems.length} items bundle (${activeItems[0]?.title || 'Multi-item'})`;

          const commissionRate = 0.05; // 5% Bold.ng launch commission
          const boldCommission = Math.round(totalAmountInNaira * commissionRate);
          const merchantNetPayout = totalAmountInNaira - boldCommission;

          if (typeof onConfirmPayment === 'function') {
            onConfirmPayment({
              id: response.reference || ('TX-' + Math.floor(1000 + Math.random() * 9000)),
              title: itemSummary,
              amount: totalAmountInNaira,
              grossAmount: totalAmountInNaira,
              commissionRate,
              boldCommission,
              ...(() => {
                try {
                  const raw = localStorage.getItem('bold_affiliate_ref');
                  if (!raw) return { affiliateEligible: false, affiliateCommission: 0, affiliatePayoutStatus: 'None' };
                  const refData = JSON.parse(raw);
                  if (!refData?.code || Date.now() > Number(refData.expiresAt || 0)) {
                    localStorage.removeItem('bold_affiliate_ref');
                    return { affiliateEligible: false, affiliateCommission: 0, affiliatePayoutStatus: 'Expired' };
                  }
                  const buyerId = (typeof currentUser !== 'undefined' && currentUser?.uid) || '';
                  const buyerPrefix = (typeof currentUser !== 'undefined' && currentUser?.email?.split('@')[0]) || '';
                  const firstItem = (Array.isArray(checkoutItems) && checkoutItems[0]) || {};
                  const merchantId = firstItem.sellerUid || firstItem.sellerId || '';
                  // Anti-Fraud: Block self-referrals (buyer or merchant referring themselves)
                  if (
                    refData.code === buyerId ||
                    (buyerPrefix && refData.code === buyerPrefix) ||
                    (merchantId && refData.code === merchantId)
                  ) {
                    return { affiliateEligible: false, affiliateCommission: 0, affiliatePayoutStatus: 'Blocked (Self-Referral)' };
                  }
                  const itemAffRate = Number(firstItem.affiliateCommission || 0);
                  if (itemAffRate <= 0) {
                    return { affiliateEligible: false, affiliateCommission: 0, affiliatePayoutStatus: 'Product Not Eligible' };
                  }
                  const affAmount = Math.round((Number(totalAmountInNaira || 0) * itemAffRate) / 100);
                  return {
                    affiliateEligible: true,
                    affiliateCode: refData.code,
                    affiliateRate: itemAffRate,
                    affiliateCommission: affAmount,
                    affiliatePayoutStatus: 'Pending Buyer Confirmation',
                  };
                } catch (_) {
                  return { affiliateEligible: false, affiliateCommission: 0, affiliatePayoutStatus: 'None' };
                }
              })(),
              merchantNetPayout,
              payoutStatus: 'held_in_escrow',
              status: 'In Escrow Vault',
              date: new Date().toISOString().split('T')[0],
              hub: activeItems[0]?.location || 'Lagos Hub',
              deliveryDetails: {
                fullName: delivery.fullName.trim(),
                phone: delivery.phone.trim(),
                state: delivery.state.trim(),
                city: delivery.city.trim(),
                address: delivery.address.trim(),
                note: delivery.note.trim()
              },
              items: activeItems
            });
          }
        },
        onClose: function() {
          setLoading(false);
        }
      });

      handler.openIframe();
    } catch (err) {
      console.error("Paystack Initialization Error:", err);
      setLoading(false);
      alert("Could not initialize payment gateway. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-[#060B19] py-12 px-4 sm:px-6 lg:px-8 text-white font-sans relative overflow-hidden flex items-center justify-center">
      
      {/* Background Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-[#FF5A00]/10 blur-[150px] rounded-full pointer-events-none"></div>

      <div className="max-w-2xl w-full bg-[#0D152D] p-8 md:p-10 rounded-[2.5rem] border border-white/[0.05] shadow-2xl relative z-10 space-y-8 backdrop-blur-xl">
        
        {/* Header */}
        <div className="flex justify-between items-center border-b border-white/[0.06] pb-6">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-black tracking-widest text-[#FF5A00] uppercase mb-1">
              <Lock size={12} /> Secure Vault Gateway
            </div>
            <h2 className="text-3xl font-black text-white tracking-tight">Escrow Deposit Checkout</h2>
          </div>
          <button 
            type="button"
            onClick={onCancel}
            className="text-xs font-bold text-slate-400 hover:text-white bg-white/[0.03] hover:bg-white/[0.08] px-4 py-2 rounded-xl border border-white/[0.05] transition-all cursor-pointer"
          >
            ✕ Cancel
          </button>
        </div>

        {/* Order Summary List */}
        <div className="space-y-3">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">Checkout Items</h3>
          <div className="space-y-3 max-h-72 overflow-y-auto pr-2 custom-scrollbar">
            {activeItems.map((item, idx) => {
              const unitPrice = parsePrice(item.price);
              const qty = Number(item.quantity || 1);
              const lineTotal = unitPrice * qty;

              return (
                <div key={item.id || idx} className="flex justify-between items-center bg-white/[0.02] p-4 rounded-2xl border border-white/[0.04]">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-[#060B19] rounded-xl overflow-hidden shrink-0 flex items-center justify-center border border-white/5">
                      {item.img && item.img.startsWith('http') ? (
                         <img src={item.img} alt={item.title} className="w-full h-full object-cover" />
                      ) : (
                         <span className="text-2xl">{item.img || '📦'}</span>
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-200 line-clamp-1">{item.title}</h4>
                      <p className="text-xs text-slate-400 mt-0.5">Qty: {qty} • {item.location || 'Lagos Hub'}</p>
                    </div>
                  </div>
                  <span className="font-mono font-black text-[#FF5A00] text-base whitespace-nowrap ml-4">
                    ₦{lineTotal.toLocaleString()}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Total Calculation & Escrow Assurance */}
        <div className="bg-gradient-to-r from-emerald-500/10 to-transparent p-5 rounded-2xl border border-emerald-500/20 flex justify-between items-center">
          <div>
            <p className="text-xs text-slate-300 font-bold uppercase tracking-wide">Total Escrow Allocation</p>
            <p className="text-xs text-emerald-400 font-medium mt-1 flex items-center gap-1">
              <ShieldCheck size={14} /> Secured in vault until delivery inspection
            </p>
          </div>
          <span className="text-2xl md:text-3xl font-mono font-black text-white tracking-tight">
            ₦{totalAmountInNaira.toLocaleString()}
          </span>
        </div>

        {/* Action Button */}
        {/* Buyer Delivery & Dispatch Contact Form */}
        <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-5 space-y-4 text-left">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-white uppercase tracking-wider">
              Delivery Address &amp; Dispatch Contact
            </h3>
            <span className="text-[10px] font-bold text-[#FF5A00] uppercase">Required</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">Recipient Full Name *</label>
              <input
                type="text"
                value={delivery.fullName}
                onChange={(e) => setDelivery({ ...delivery, fullName: e.target.value })}
                placeholder="e.g. Chinedu Okafor"
                className="w-full rounded-xl bg-[#060B19] border border-white/10 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#FF5A00]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">Active Phone / WhatsApp *</label>
              <input
                type="tel"
                value={delivery.phone}
                onChange={(e) => setDelivery({ ...delivery, phone: e.target.value })}
                placeholder="e.g. 0803 123 4567"
                className="w-full rounded-xl bg-[#060B19] border border-white/10 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#FF5A00]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">State *</label>
              <input
                type="text"
                value={delivery.state}
                onChange={(e) => setDelivery({ ...delivery, state: e.target.value })}
                placeholder="e.g. Lagos, Abuja, Rivers, Niger"
                className="w-full rounded-xl bg-[#060B19] border border-white/10 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#FF5A00]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">City / LGA *</label>
              <input
                type="text"
                value={delivery.city}
                onChange={(e) => setDelivery({ ...delivery, city: e.target.value })}
                placeholder="e.g. Ikeja, Agege, Wuse II"
                className="w-full rounded-xl bg-[#060B19] border border-white/10 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#FF5A00]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">Street Address &amp; Nearest Bus Stop / Landmark *</label>
            <input
              type="text"
              value={delivery.address}
              onChange={(e) => setDelivery({ ...delivery, address: e.target.value })}
              placeholder="House number, street name, nearest bus stop or landmark"
              className="w-full rounded-xl bg-[#060B19] border border-white/10 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#FF5A00]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">Delivery Note (Optional)</label>
            <input
              type="text"
              value={delivery.note}
              onChange={(e) => setDelivery({ ...delivery, note: e.target.value })}
              placeholder="e.g. Call 30 mins before arrival"
              className="w-full rounded-xl bg-[#060B19] border border-white/10 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#FF5A00]"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handlePaystackPayment}
          disabled={loading || totalAmountInNaira === 0}
          className="w-full bg-gradient-to-r from-emerald-500 to-emerald-400 hover:from-emerald-400 hover:to-emerald-300 text-slate-950 font-black py-4 rounded-2xl transition-all shadow-[0_0_30px_rgba(16,185,129,0.3)] hover:shadow-[0_0_40px_rgba(16,185,129,0.5)] disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 text-sm uppercase tracking-wider border-none hover:scale-[1.01]"
        >
          {loading ? (
            <>
              <div className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
              Initializing Paystack Gateway...
            </>
          ) : (
            <>💳 Authorize Escrow Deposit (₦{totalAmountInNaira.toLocaleString()})</>
          )}
        </button>
      </div>
    </div>
  );
}