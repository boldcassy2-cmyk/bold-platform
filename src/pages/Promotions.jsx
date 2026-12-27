import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { doc, updateDoc, collection, addDoc, getDocs, serverTimestamp } from 'firebase/firestore';
import { Rocket, Flame, Pin, CheckCircle, Package, ArrowRight, TrendingUp } from 'lucide-react';

const NAIRA = '\u20A6';

const AD_TIERS = [
  {
    id: 'broadcast',
    name: 'Broadcast VIP',
    badge: 'VIP',
    Icon: Rocket,
    description: 'Top priority placement across the marketplace feed and search results.',
    price: 5000,
    days: 7,
    color: 'bg-gradient-to-br from-amber-400 to-[#FF5A00]',
    border: 'border-amber-400',
    weight: 3
  },
  {
    id: 'trending',
    name: 'Trending',
    badge: 'BOOST',
    Icon: Flame,
    description: 'Pushed ahead of standard listings inside your category.',
    price: 2500,
    days: 7,
    color: 'bg-slate-800',
    border: 'border-[#FF5A00]',
    weight: 2
  },
  {
    id: 'sidebar',
    name: 'Spotlight',
    badge: 'FEATURED',
    Icon: Pin,
    description: 'Highlighted in featured/recommended slots for extra daily buyer eyes.',
    price: 1000,
    days: 7,
    color: 'bg-slate-900',
    border: 'border-slate-700',
    weight: 1
  }
];

export default function Promotions({ uploadedItems = [], currentUser, onNavigate }) {
  const [selectedItemId, setSelectedItemId] = useState('');
  const [selectedTierId, setSelectedTierId] = useState('');
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [allPlatformItems, setAllPlatformItems] = useState([]);

  const isCeo =
    ['boldcassy2@gmail.com', 'ceo@thebold.com.ng'].includes((currentUser?.email || '').toLowerCase()) ||
    String(currentUser?.role || '').toLowerCase() === 'ceo';

  useEffect(() => {
    if (!isCeo || !db) return;
    let active = true;
    getDocs(collection(db, 'products'))
      .then((snap) => {
        if (!active) return;
        const list = snap.docs.map((d) => ({ ...d.data(), id: d.id, docId: d.id }));
        setAllPlatformItems(list);
      })
      .catch((err) => console.error('CEO Promotions fetch error:', err));
    return () => { active = false; };
  }, [isCeo]);

  const displayItems = isCeo && allPlatformItems.length > 0 ? allPlatformItems : uploadedItems;
  const selectedItem = displayItems.find((i) => (i.id || i.docId) === selectedItemId);
  const selectedTier = AD_TIERS.find((t) => t.id === selectedTierId);

  const activatePromotionAfterPayment = async (paystackReference) => {
    try {
      const now = new Date();
      const isFreeBoost = String(paystackReference || '').startsWith('CEO-FREE-BOOST-');
      const expiresAt = new Date(now.getTime() + selectedTier.days * 24 * 60 * 60 * 1000).toISOString();
      const targetDocId = selectedItem?.docId || selectedItem?.id || selectedItemId;
      const itemRef = doc(db, 'products', targetDocId);

      await updateDoc(itemRef, {
        isFeatured: true,
        promotionSettings: {
          adPlacement: selectedTier.id,
          tierName: selectedTier.name,
          weight: selectedTier.weight,
          pricePaid: isFreeBoost ? 0 : selectedTier.price,
          paystackReference: paystackReference || '',
          promotedAt: now.toISOString(),
          expiresAt,
          active: true,
          impressions: 0,
          clicks: 0
        }
      });

      await addDoc(collection(db, 'promotions_log'), {
        productId: targetDocId,
        productTitle: selectedItem?.title || '',
        sellerId: selectedItem?.sellerId || selectedItem?.merchantId || selectedItem?.ownerUid || selectedItem?.userId || currentUser?.uid || '',
        sellerEmail: currentUser?.email || '',
        tierId: selectedTier.id,
        tierName: selectedTier.name,
        amount: isFreeBoost ? 0 : selectedTier.price,
        days: selectedTier.days,
        paystackReference: paystackReference || '',
        expiresAt,
        createdAt: serverTimestamp()
      });

      setSuccess(true);
    } catch (err) {
      console.error('Promotion Activation Error:', err);
      alert('Payment succeeded (Ref: ' + paystackReference + '), but activating the listing failed. Please contact support with your reference.');
    } finally {
      setProcessing(false);
    }
  };

  const handleBoostPayment = () => {
    if (!selectedItemId || !selectedTier) {
      alert('Please select both a listing and a promotion package.');
      return;
    }

    if (!window.PaystackPop) {
      alert('Paystack SDK failed to load. Please check your internet connection or disable ad blockers.');
      return;
    }

    const publicKey = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || 'pk_live_0c84f6825e054064023e208a41e1f3ad34cf0f2d';
    const amountInKobo = Math.round(selectedTier.price * 100);
    const txRef = 'BOLD-PROMO-' + Date.now();

    setProcessing(true);

    try {
      const handler = window.PaystackPop.setup({
        key: publicKey,
        email: currentUser?.email || 'merchant@bold.ng',
        amount: amountInKobo,
        currency: 'NGN',
        ref: txRef,
        metadata: {
          custom_fields: [
            {
              display_name: 'Promotion Tier',
              variable_name: 'promotion_tier',
              value: `${selectedTier.name} (${selectedTier.days} Days)`
            },
            {
              display_name: 'Product Title',
              variable_name: 'product_title',
              value: selectedItem?.title || selectedItemId
            }
          ]
        },
        callback: function (response) {
          activatePromotionAfterPayment(response.reference || txRef);
        },
        onClose: function () {
          setProcessing(false);
        }
      });

      handler.openIframe();
    } catch (err) {
      console.error('Paystack Initialization Error:', err);
      setProcessing(false);
      alert('Could not initialize payment gateway. Please try again.');
    }
  };

  if (displayItems.length === 0) {
    return (
      <div className="min-h-screen bg-[#0B132B] py-20 px-4 flex items-center justify-center">
        <div className="bg-[#16223F] p-10 rounded-3xl border border-slate-800 text-center max-w-lg shadow-2xl">
          <TrendingUp size={48} className="mx-auto text-slate-500 mb-4" />
          <h2 className="text-2xl font-black text-white mb-2">Boost Your Sales</h2>
          <p className="text-slate-400 text-sm mb-6">
            List a product or service first so you can promote it to higher-visibility placements on Bold.ng.
          </p>
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('addproduct')}
            className="bg-[#FF5A00] hover:bg-[#e05000] text-white font-bold py-3 px-8 rounded-xl transition cursor-pointer"
          >
            Create Your First Listing
          </button>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-[#0B132B] flex items-center justify-center p-4">
        <div className="bg-emerald-950/40 border border-emerald-500 p-10 rounded-3xl text-center max-w-md w-full backdrop-blur-md">
          <CheckCircle size={64} className="mx-auto text-emerald-500 mb-6 animate-pulse" />
          <h2 className="text-3xl font-black text-white mb-2">Promotion Active!</h2>
          <p className="text-emerald-200 text-sm mb-6">
            Your listing is now boosted under <span className="font-bold">{selectedTier?.name}</span> for {selectedTier?.days} days.
          </p>
          <p className="text-slate-400 text-xs">Redirecting to your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B132B] py-10 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <TrendingUp className="text-[#FF5A00]" size={32} />
            Promote Listings
          </h1>
          <p className="text-slate-400 mt-2 text-sm max-w-2xl">
            Put your products and services in front of active buyers with priority placement on Bold.ng.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 space-y-4">
            <h2 className="text-white uppercase tracking-wider text-xs font-black border-b border-slate-700 pb-2">
              1. Select Listing
            </h2>

            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
              {displayItems.map((item) => {
                const id = item.id || item.docId;
                const isSelected = selectedItemId === id;
                const promo = item.promotionSettings;
                const isExpired = promo?.expiresAt ? new Date(promo.expiresAt).getTime() < Date.now() : false;
                const isPromoted = Boolean(promo?.active) && !isExpired;
                const daysLeft = promo?.expiresAt ? Math.max(0, Math.ceil((new Date(promo.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))) : 0;
                const promoViews = Number(promo?.impressions || 0);
                const promoClicks = Number(promo?.clicks || 0);
                const promoCtr = promoViews > 0 ? ((promoClicks / promoViews) * 100).toFixed(1) : '0.0';

                return (
                  <div
                    key={id}
                    onClick={() => setSelectedItemId(id)}
                    className={`flex gap-3 p-3 rounded-2xl border-2 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-[#FF5A00] bg-[#FF5A00]/10'
                        : 'border-slate-800 bg-[#16223F] hover:border-slate-600'
                    }`}
                  >
                    <div className="w-16 h-16 bg-slate-900 rounded-xl overflow-hidden shrink-0">
                      {item.img?.startsWith('http') ? (
                        <img src={item.img} alt={item.title} className="w-full h-full object-cover" />
                      ) : (
                        <Package className="w-full h-full p-4 text-slate-600" />
                      )}
                    </div>
                    <div className="flex flex-col justify-center overflow-hidden">
                      <h3 className="text-sm font-bold text-white truncate">{item.title}</h3>
                      <p className="text-[#FF5A00] font-black text-xs mt-1">
                        {NAIRA}{Number(item.price || 0).toLocaleString('en-NG')}
                      </p>
                      {isPromoted && (
                        <div className="mt-1.5 space-y-1">
                          <span className="inline-block text-[10px] text-emerald-400 font-bold">
                            Active: {promo?.tierName || promo?.adPlacement} • {daysLeft}d left
                          </span>
                          <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-300 font-semibold">
                            <span>Views: {promoViews.toLocaleString()}</span>
                            <span>•</span>
                            <span>Clicks: {promoClicks.toLocaleString()}</span>
                            <span>•</span>
                            <span className="text-[#FF5A00]">CTR: {promoCtr}%</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-white uppercase tracking-wider text-xs font-black border-b border-slate-700 pb-2">
              2. Choose Promotion Package
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {AD_TIERS.map((tier) => {
                const TierIcon = tier.Icon;
                const isSelected = selectedTierId === tier.id;
                const isVipSelected = isSelected && tier.id === 'broadcast';

                return (
                  <div
                    key={tier.id}
                    onClick={() => setSelectedTierId(tier.id)}
                    className={`relative p-6 rounded-3xl border-2 cursor-pointer transition-all flex flex-col h-full ${
                      isSelected
                        ? `border-white shadow-[0_0_25px_rgba(255,90,0,0.3)] ${tier.color}`
                        : `border-transparent opacity-75 hover:opacity-100 ${tier.color}`
                    } ${tier.border} border`}
                  >
                    {tier.id === 'broadcast' && (
                      <div className="absolute -top-3 right-4 bg-red-600 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider">
                        Most Popular
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <TierIcon
                        size={20}
                        className={isVipSelected ? 'text-amber-950' : 'text-[#FF5A00]'}
                      />
                      <h3 className={`text-xl font-black ${isVipSelected ? 'text-amber-950' : 'text-white'}`}>
                        {tier.name}
                      </h3>
                    </div>

                    <p className={`text-sm mt-2 flex-grow ${isVipSelected ? 'text-amber-900/90 font-medium' : 'text-slate-300'}`}>
                      {tier.description}
                    </p>

                    <div className="mt-6 pt-4 border-t border-black/10 flex items-center justify-between">
                      <div>
                        <span className={`text-2xl font-black ${isVipSelected ? 'text-amber-950' : 'text-white'}`}>
                          {NAIRA}{tier.price.toLocaleString('en-NG')}
                        </span>
                        <span className={`text-xs block ${isVipSelected ? 'text-amber-900/80' : 'text-slate-400'}`}>
                          for {tier.days} Days
                        </span>
                      </div>
                      {isSelected && (
                        <CheckCircle className={isVipSelected ? 'text-amber-950' : 'text-white'} size={24} />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 pt-6 border-t border-slate-700">
              <button
                type="button"
                onClick={handleBoostPayment}
                disabled={!selectedItemId || !selectedTierId || processing}
                className="w-full bg-[#FF5A00] hover:bg-[#e05000] text-white font-black py-4 rounded-2xl transition-all shadow-[0_4px_20px_rgba(255,90,0,0.4)] disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2 cursor-pointer"
              >
                {processing ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Activating Promotion...
                  </>
                ) : (
                  <>
                    Activate {selectedTier ? `${selectedTier.name} (${NAIRA}${selectedTier.price.toLocaleString('en-NG')})` : 'Promotion'}
                    <ArrowRight size={20} />
                  </>
                )}
              </button>
              {(['boldcassy2@gmail.com', 'ceo@thebold.com.ng'].includes((currentUser?.email || '').toLowerCase()) || String(currentUser?.role || '').toLowerCase() === 'ceo') && (
                <button
                  type="button"
                  onClick={() => activatePromotionAfterPayment('CEO-FREE-BOOST-' + Date.now())}
                  disabled={!selectedItemId || !selectedTierId || processing}
                  className="w-full mt-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black py-3.5 rounded-2xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  CEO Free Boost ({NAIRA}0 - Sponsor Immediately)
                </button>
              )}
              <p className="text-center text-xs text-slate-400 mt-3 font-medium">
                Updates your listing placement metadata in Firestore and logs the promotion in <code>promotions_log</code>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
