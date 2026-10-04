import React from 'react';

export default function MerchantMatrix({ onNavigate }) {
  const tiers = [
    {
      name: 'Starter Node',
      fee: 'Free',
      features: ['Up to 5 Active Listings', 'Standard Escrow Protection', 'Lagos Hub Support', 'Basic WhatsApp Integration'],
      badgeColor: 'border-slate-700 bg-slate-900/60'
    },
    {
      name: 'Verified Merchant',
      fee: '₦5,000 / mo',
      features: ['Unlimited Product Listings', 'Priority Escrow Vault Release', 'Trending Ad Placements', 'Dedicated Account Verification Badge', 'Automated Settlement Tracking'],
      badgeColor: 'border-[#FF5A00] bg-orange-950/20 shadow-[0_0_20px_rgba(255,90,0,0.15)]'
    },
    {
      name: 'Enterprise Hub',
      fee: '₦20,000 / mo',
      features: ['Multi-Staff Access & Role Guard', 'API Webhook Integrations', 'Custom Storefront Subdomain', 'Instant Escrow Liquidation', 'Zero Commission on First ₦2M Volume'],
      badgeColor: 'border-amber-500/50 bg-amber-950/20'
    }
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 animate-fadeIn">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="text-xs font-mono font-bold uppercase tracking-widest text-[#FF5A00] bg-orange-950/40 px-3 py-1 rounded-full border border-orange-500/30">
          Vendor Tiers & Matrix
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-white mt-4 tracking-tight">
          Choose Your Merchant Growth Matrix
        </h1>
        <p className="text-slate-400 text-sm mt-3">
          Scale your business securely across Lagos, Abuja, and nationwide with Nigeria's most trusted escrow marketplace infrastructure.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        {tiers.map((tier, idx) => (
          <div key={idx} className={`rounded-2xl p-6 border flex flex-col justify-between ${tier.badgeColor}`}>
            <div>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-black text-white">{tier.name}</h3>
                <span className="text-sm font-bold text-[#FF5A00] font-mono">{tier.fee}</span>
              </div>
              <ul className="space-y-3 mb-8">
                {tier.features.map((feat, fIdx) => (
                  <li key={fIdx} className="text-xs text-slate-300 flex items-center gap-2">
                    <span className="text-[#FF5A00]">✔</span> {feat}
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('apply-vendor')}
              className="w-full py-3 rounded-xl bg-[#FF5A00] hover:bg-orange-600 text-white font-black text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              Select Matrix Tier
            </button>
          </div>
        ))}
      </div>

      <div className="bg-[#16223F] border border-slate-800 rounded-2xl p-6 text-center">
        <h4 className="text-white font-black text-sm mb-2">Need a Custom Enterprise Setup?</h4>
        <p className="text-xs text-slate-400 max-w-xl mx-auto mb-4">
          If you run high-volume wholesale imports or multiple physical hubs, our engineering team can configure custom ERP syncs and tailored escrow release rules.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 rounded-xl text-xs font-black cursor-pointer transition-colors"
        >
          Return to Central Hub
        </button>
      </div>
    </div>
  );
}