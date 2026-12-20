import React, { useState } from 'react';

export const AD_TIERS = [
  {
    code: 'category_top',
    name: 'Category Boost',
    durationDays: 7,
    priceNaira: 3500,
    boostWeight: 10,
    badge: 'Popular',
    perks: [
      'Pinned to the top of its category for 7 days',
      'Orange "Sponsored" badge on your listing card',
      'Instant activation after Paystack verification',
    ],
  },
  {
    code: 'home_spotlight',
    name: 'Homepage Spotlight',
    durationDays: 14,
    priceNaira: 7500,
    boostWeight: 20,
    badge: 'Best Value',
    perks: [
      'Featured at the top of the Bold.ng Homepage for 14 days',
      'Category top priority + "Sponsored" badge',
      'Up to 4x more buyer calls & WhatsApp chats',
    ],
  },
  {
    code: 'viral_pro',
    name: 'Bold Viral Pro',
    durationDays: 30,
    priceNaira: 15000,
    boostWeight: 30,
    badge: 'Maximum Reach',
    perks: [
      'Highest Homepage & Category ranking for 30 days',
      'Priority push to Bold.ng Social Feeds (Facebook, IG & Shorts)',
      'Dedicated Escrow-Verified Spotlight badge',
    ],
  },
];

export default function PromoteListingModal({
  isOpen,
  onClose,
  product,
  sellerEmail = '',
  sellerId = '',
}) {
  const [selectedTier, setSelectedTier] = useState('home_spotlight');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !product) return null;

  const productId = product.id || product.docId;
  const activeTier = AD_TIERS.find((t) => t.code === selectedTier) || AD_TIERS[1];

  const handleProceedToPay = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/ads/create-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          tierCode: activeTier.code,
          sellerEmail: sellerEmail || product.sellerEmail || '',
          sellerId: sellerId || product.sellerId || product.userId || '',
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.authorization_url) {
        throw new Error(data.error || 'Unable to start payment. Please try again.');
      }

      // Redirect seller to Paystack hosted checkout
      window.location.href = data.authorization_url;
    } catch (err) {
      setError(err.message || 'Payment initialization failed.');
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white shadow-2xl overflow-hidden border border-slate-200 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#0B132B] px-5 py-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#FF5A00]">
              Bold.ng Paid Promotion
            </p>
            <h2 className="text-lg font-extrabold text-white line-clamp-1">
              Boost: {product.title || product.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white text-2xl leading-none px-2 cursor-pointer"
            aria-label="Close"
          >
            &times;
          </button>
        </div>

        {/* Tier Cards */}
        <div className="p-5 space-y-3 overflow-y-auto">
          {AD_TIERS.map((tier) => {
            const isSelected = tier.code === selectedTier;
            return (
              <button
                key={tier.code}
                type="button"
                onClick={() => setSelectedTier(tier.code)}
                className={`w-full text-left rounded-xl p-4 border-2 transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#FF5A00] bg-orange-50/50 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-[#0B132B] text-base">
                        {tier.name}
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#0B132B] text-white">
                        {tier.badge}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Runs for {tier.durationDays} days &bull; Auto-expires cleanly
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-black text-[#FF5A00]">
                      ₦{tier.priceNaira.toLocaleString('en-NG')}
                    </p>
                  </div>
                </div>

                <ul className="mt-2.5 space-y-1">
                  {tier.perks.map((perk, idx) => (
                    <li key={idx} className="text-xs text-slate-700 flex items-center gap-1.5">
                      <span className="text-[#FF5A00] font-bold">&#10003;</span>
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}
        </div>

        {/* Footer CTA */}
        <div className="border-t border-slate-200 bg-slate-50 px-5 py-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">Total due via Paystack</p>
            <p className="text-xl font-black text-[#0B132B]">
              ₦{activeTier.priceNaira.toLocaleString('en-NG')}
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={handleProceedToPay}
            className="px-5 py-3 rounded-xl bg-[#FF5A00] hover:bg-[#e04f00] disabled:opacity-60 text-white font-extrabold text-sm shadow-md transition-colors cursor-pointer"
          >
            {loading ? 'Connecting to Paystack...' : `Pay & Boost (${activeTier.durationDays}d)`}
          </button>
        </div>
      </div>
    </div>
  );
}
