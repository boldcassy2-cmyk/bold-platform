import React, { useState } from 'react';
import { db } from '../firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { Rocket, Zap, Megaphone, CheckCircle, Package, ArrowRight, TrendingUp } from 'lucide-react';

const AD_TIERS = [
  {
    id: 'broadcast',
    name: '🚀 Broadcast VIP',
    description: 'Guaranteed #1 placement across the entire marketplace and search results.',
    price: 5000,
    days: 7,
    color: 'bg-gradient-to-br from-amber-400 to-[#FF5A00]',
    border: 'border-amber-400',
    text: 'text-amber-950',
    weight: 3
  },
  {
    id: 'trending',
    name: '🔥 Trending',
    description: 'Pushed above all free listings in your specific categories.',
    price: 2500,
    days: 7,
    color: 'bg-slate-800',
    border: 'border-[#FF5A00]',
    text: 'text-[#FF5A00]',
    weight: 2
  },
  {
    id: 'sidebar',
    name: '📌 Spotlight',
    description: 'Pinned to the recommended section for extra daily views.',
    price: 1000,
    days: 7,
    color: 'bg-slate-900',
    border: 'border-slate-700',
    text: 'text-slate-300',
    weight: 1
  }
];

export default function Promotions({ uploadedItems = [], onNavigate }) {
  const [selectedItemId, setSelectedItemId] = useState('');
  const [selectedTierId, setSelectedTierId] = useState('');
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleBoostPayment = async () => {
    if (!selectedItemId || !selectedTierId) {
      alert("Please select both a listing and an ad package.");
      return;
    }

    setProcessing(true);

    try {
      // In production, this is where Paystack pops up. 
      // For now, we simulate a 1.5s secure payment handshake.
      await new Promise(resolve => setTimeout(resolve, 1500));

      const itemRef = doc(db, 'products', selectedItemId);
      
      // Instantly update the product's algorithm weight in Firestore
      await updateDoc(itemRef, {
        promotionSettings: {
          adPlacement: selectedTierId,
          promotedAt: new Date().toISOString(),
          active: true
        }
      });

      setSuccess(true);
      
      // Auto redirect to dashboard after success
      setTimeout(() => {
        onNavigate('seller_dashboard');
      }, 3000);

    } catch (error) {
      console.error("Promotion Error:", error);
      alert("Failed to process promotion: " + error.message);
    } finally {
      setProcessing(false);
    }
  };

  if (uploadedItems.length === 0) {
    return (
      <div className="min-h-screen bg-[#0B132B] py-20 px-4 flex items-center justify-center">
        <div className="bg-[#16223F] p-10 rounded-3xl border border-slate-800 text-center max-w-lg shadow-2xl">
          <TrendingUp size={48} className="mx-auto text-slate-500 mb-4" />
          <h2 className="text-2xl font-black text-white mb-2">Boost Your Sales</h2>
          <p className="text-slate-400 text-sm mb-6">
            You need to list an item first before you can promote it to the top of the marketplace.
          </p>
          <button 
            onClick={() => onNavigate('addproduct')}
            className="bg-[#FF5A00] hover:bg-[#e05000] text-white font-bold py-3 px-8 rounded-xl transition"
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
          <h2 className="text-3xl font-black text-white mb-2">Ad Activated!</h2>
          <p className="text-emerald-200 text-sm mb-6">
            Payment successful. Your listing has been instantly boosted to the top of the marketplace algorithm.
          </p>
          <p className="text-slate-400 text-xs">Redirecting to your shop...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B132B] py-10 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Header */}
        <div>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Megaphone className="text-[#FF5A00]" size={32} />
            Promote Listings
          </h1>
          <p className="text-slate-400 mt-2 text-sm max-w-2xl">
            Skip the line. Push your inventory to the very top of Bold.ng search results and get up to 10x more buyer views instantly.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Select Item */}
          <div className="lg:col-span-1 space-y-4">
            <h2 className="text-lg font-black text-white uppercase tracking-wider text-xs border-b border-slate-700 pb-2">
              1. Select Listing
            </h2>
            
            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
              {uploadedItems.map((item) => (
                <div 
                  key={item.id}
                  onClick={() => setSelectedItemId(item.id)}
                  className={`flex gap-3 p-3 rounded-2xl border-2 cursor-pointer transition-all ${
                    selectedItemId === item.id 
                      ? 'border-[#FF5A00] bg-[#FF5A00]/10' 
                      : 'border-slate-800 bg-[#16223F] hover:border-slate-600'
                  }`}
                >
                  <div className="w-16 h-16 bg-slate-900 rounded-xl overflow-hidden shrink-0">
                    {item.img ? (
                      <img src={item.img} alt={item.title} className="w-full h-full object-cover" />
                    ) : (
                      <Package className="w-full h-full p-4 text-slate-600" />
                    )}
                  </div>
                  <div className="flex flex-col justify-center overflow-hidden">
                    <h3 className="text-sm font-bold text-white truncate">{item.title}</h3>
                    <p className="text-[#FF5A00] font-black text-xs mt-1">₦{Number(item.price).toLocaleString()}</p>
                    {item.promotionSettings?.adPlacement && (
                      <span className="text-[10px] text-emerald-400 font-bold mt-1">
                        Currently Promoted
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Select Tier */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-lg font-black text-white uppercase tracking-wider text-xs border-b border-slate-700 pb-2">
              2. Choose Ad Package
            </h2>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {AD_TIERS.map((tier) => (
                <div 
                  key={tier.id}
                  onClick={() => setSelectedTierId(tier.id)}
                  className={`relative p-6 rounded-3xl border-2 cursor-pointer transition-all flex flex-col h-full ${
                    selectedTierId === tier.id 
                      ? `border-white shadow-[0_0_25px_rgba(255,90,0,0.3)] ${tier.color}` 
                      : `border-transparent opacity-60 hover:opacity-100 ${tier.color}`
                  } ${tier.border} border`}
                >
                  {tier.id === 'broadcast' && (
                    <div className="absolute -top-3 right-4 bg-red-600 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider">
                      Highly Recommended
                    </div>
                  )}
                  
                  <h3 className={`text-xl font-black ${selectedTierId === tier.id && tier.id === 'broadcast' ? 'text-amber-950' : 'text-white'}`}>
                    {tier.name}
                  </h3>
                  <p className={`text-sm mt-2 flex-grow ${selectedTierId === tier.id && tier.id === 'broadcast' ? 'text-amber-900/80 font-medium' : 'text-slate-400'}`}>
                    {tier.description}
                  </p>
                  
                  <div className="mt-6 pt-4 border-t border-black/10 flex items-center justify-between">
                    <div>
                      <span className={`text-2xl font-black ${selectedTierId === tier.id && tier.id === 'broadcast' ? 'text-amber-950' : 'text-white'}`}>
                        ₦{tier.price.toLocaleString()}
                      </span>
                      <span className={`text-xs block ${selectedTierId === tier.id && tier.id === 'broadcast' ? 'text-amber-900/80' : 'text-slate-500'}`}>
                        for {tier.days} Days
                      </span>
                    </div>
                    {selectedTierId === tier.id && (
                      <CheckCircle className={tier.id === 'broadcast' ? 'text-amber-950' : 'text-white'} size={24} />
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Checkout Area */}
            <div className="mt-8 pt-6 border-t border-slate-700">
              <button
                onClick={handleBoostPayment}
                disabled={!selectedItemId || !selectedTierId || processing}
                className="w-full bg-[#FF5A00] hover:bg-[#e05000] text-white font-black py-4 rounded-2xl transition-all shadow-[0_4px_20px_rgba(255,90,0,0.4)] disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2 cursor-pointer"
              >
                {processing ? (
                  <><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> Processing Secure Payment...</>
                ) : (
                  <>Checkout & Activate Ad <ArrowRight size={20} /></>
                )}
              </button>
              <p className="text-center text-xs text-slate-500 mt-3 font-medium">
                Payments are processed securely. Your listing is boosted instantly upon successful payment.
              </p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}