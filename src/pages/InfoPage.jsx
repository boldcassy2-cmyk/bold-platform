import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';

const INFO_CONTENT = {
  about: {
    badge: 'Get to Know Us',
    title: 'About Bold.ng',
    subtitle: "Nigeria's 2-in-1 High-Trust Hybrid Marketplace connecting verified businesses and independent sellers nationwide.",
    highlights: [
      { title: 'Verified Merchants (Escrow Protected)', desc: 'Shop confidently with CAC-vetted businesses. Your Naira stays safely locked in Bold Escrow until your item arrives as described.' },
      { title: 'Solo Sellers & Services (Direct Connect)', desc: 'Discover local vendors, artisans, and service providers across Nigeria and deal directly via WhatsApp or phoneâ€”zero middleman markup.' },
      { title: 'Built for Nigerian Commerce', desc: 'Headquartered in Ikeja, Lagos, Bold.ng is engineered to eliminate "What I Ordered vs. What I Got" while helping small businesses scale.' }
    ],
    ctaLabel: 'Explore the Marketplace',
    ctaPage: 'marketplace'
  },
  academy: {
    badge: 'Careers & Academy',
    title: 'Bold.ng Careers & Vendor Academy',
    subtitle: 'Grow your career in Nigerian e-commerce or master digital selling with our free merchant training resources.',
    highlights: [
      { title: 'Bold Vendor Academy', desc: 'Step-by-step playbooks on product photography, Naira pricing strategies, Escrow fulfillment, and converting WhatsApp leads into repeat buyers.' },
      { title: 'Merchant Onboarding & Trust Ops', desc: 'We are building a lean, high-impact operations and verification team in Ikeja, Lagos. Send your CV and portfolio to careers@bold.ng.' },
      { title: 'Campus & City Ambassadors', desc: 'Represent Bold.ng in Lagos, Abuja, Port Harcourt, and Ibadanâ€”help local vendors get verified and earn performance bonuses.' }
    ],
    ctaLabel: 'Create a Vendor Account',
    ctaPage: 'signup'
  },
  press: {
    badge: 'Media & Newsroom',
    title: 'Press Releases & Brand Assets',
    subtitle: 'Official announcements, milestones, and media inquiries for Bold.ng.',
    highlights: [
      { title: 'Bold.ng Unveils Dual-Model Marketplace for Nigeria', desc: 'Combining Amazon-style Escrow protection for Verified Merchants with Jiji-style direct WhatsApp commerce for Solo Sellers.' },
      { title: 'Zero-Commission Founding Merchant Program', desc: 'Early verified businesses enjoy 0% platform commission during our launch window to accelerate digital adoption across Lagos and beyond.' },
      { title: 'Press & Partnership Desk', desc: 'For founder interviews, high-resolution brand kits, or media partnerships, contact support@thebold.com.ng.' }
    ],
    ctaLabel: 'Visit Marketplace',
    ctaPage: 'marketplace'
  },
  policies: {
    badge: 'Safety & Governance',
    title: 'Policies & Trust Framework',
    subtitle: 'Strict anti-scam standards and transparent rules protecting every buyer and seller on Bold.ng.',
    highlights: [
      { title: 'Zero-Tolerance Anti-Scam Enforcement', desc: 'Every Verified Merchant undergoes identity and business screening. Fraudulent listings or deceptive conduct result in permanent account bans.' },
      { title: 'Clear Separation of Transaction Modes', desc: 'Escrow protection applies strictly to Verified Merchant checkouts processed on Bold.ng. Solo Seller deals happen directly between buyer and sellerâ€”always inspect items before paying cash.' },
      { title: 'Data Privacy & NDPR Compliance', desc: 'Your personal details, phone numbers, and transaction logs are encrypted and never sold to third-party brokers.' }
    ],
    ctaLabel: 'Learn About Bold Escrow',
    ctaPage: 'footer-escrow'
  },
  brand: {
    badge: 'Make Money with Us',
    title: 'Protect & Build Your Brand',
    subtitle: 'Stand out from unverified resellers with the Bold.ng Verified Merchant badge and dedicated storefront tools.',
    highlights: [
      { title: 'Verified Merchant Trust Badge', desc: 'Display official verification status on every listing so first-time buyers checkout with confidence.' },
      { title: 'Counterfeit & Impersonation Takedowns', desc: 'Registered brand owners receive priority review to remove unauthorized sellers using their trademarked names or product photos.' },
      { title: 'Real-Time Storefront Analytics', desc: 'Track listing views, cart conversions, and escrow payouts directly from your dashboard.' }
    ],
    ctaLabel: 'Register Your Brand',
    ctaPage: 'signup'
  },
  advertise: {
    badge: 'Growth & Visibility',
    title: 'Advertise Your Products on Bold.ng',
    subtitle: 'Put your best-selling products in front of high-intent Nigerian shoppers ready to buy.',
    highlights: [
      { title: 'Homepage & Category Spotlights', desc: 'Feature your products at the top of Marketplace search results and category feeds across Lagos, Abuja, and nationwide.' },
      { title: 'Direct WhatsApp & Checkout Routing', desc: 'Drive traffic straight to your Escrow-enabled product page or your direct WhatsApp business line.' },
      { title: 'Flexible Naira Ad Packages', desc: 'Start with affordable daily or weekly promotional boosts tailored for both growing solo vendors and established retail stores.' }
    ],
    ctaLabel: 'Open Promotions Manager',
    ctaPage: 'promotions'
  },
  affiliate: {
    badge: 'Partner Program',
    title: 'Become a Bold.ng Affiliate',
    subtitle: 'Earn commissions by referring verified vendors and active shoppers to Bold.ng.',
    highlights: [
      { title: 'Vendor Onboarding Rewards', desc: 'Earn cash bonuses when businesses you refer complete verification and fulfill their first Escrow orders.' },
      { title: 'Creator & WhatsApp TV Partnerships', desc: 'Share curated Bold.ng product links on TikTok, Instagram, X, and WhatsApp Status and earn on qualifying sales.' },
      { title: 'Fast Naira Payouts', desc: 'Track your referrals transparently and withdraw earnings directly to any Nigerian bank account.' }
    ],
    ctaLabel: 'Join Bold.ng Now',
    ctaPage: 'signup'
  },
  escrow: {
    badge: 'Buyer & Seller Protection',
    title: 'Bold Escrow Secure',
    subtitle: 'How Bold.ng guarantees safe Naira payments from checkout to doorstep delivery.',
    highlights: [
      { title: 'Step 1: Buyer Pays into Bold Escrow', desc: 'When you checkout with a Verified Merchant, your payment is held securely in Escrowâ€”not released immediately to the seller.' },
      { title: 'Step 2: Merchant Ships Your Order', desc: 'The merchant dispatches your item with clear tracking and delivery timelines.' },
      { title: 'Step 3: Confirm Delivery & Release Funds', desc: 'Once you receive and inspect your item, confirm delivery on Bold.ng to release funds to the merchant. If something is wrong, our dispute team steps in.' }
    ],
    ctaLabel: 'Shop Verified Merchants',
    ctaPage: 'marketplace'
  },
  cards: {
    badge: 'Coming Soon',
    title: 'Bold Business Cards & Merchant Credit',
    subtitle: 'Working capital and virtual expense cards built for high-performing Nigerian merchants.',
    highlights: [
      { title: 'Inventory Restock Credit Lines', desc: 'Verified Merchants with consistent Escrow sales history will unlock short-term Naira inventory financing to restock fast-moving goods.' },
      { title: 'Virtual Dollar & Naira Business Cards', desc: 'Pay seamlessly for international supplier orders, digital ads, and logistics expenses.' },
      { title: 'Build Your Sales History Today', desc: 'Start selling on Bold.ng now to qualify automatically when merchant credit rolls out.' }
    ],
    ctaLabel: 'Start Selling Today',
    ctaPage: 'signup'
  },
  wallet: {
    badge: 'Account & Balance',
    title: 'Reload Your Account & Manage Payouts',
    subtitle: 'Fund your Bold.ng checkout balance or configure your Nigerian bank payout details.',
    highlights: [
      { title: 'Instant Bank Transfer & Card Checkout', desc: 'Pay seamlessly at checkout using Nigerian bank transfers, USSD, or debit cards with instant payment confirmation.' },
      { title: 'Merchant Settlement Accounts', desc: 'Add your NUBAN bank account inside your dashboard for fast Escrow settlements once buyers confirm delivery.' },
      { title: 'Full Transaction Receipts', desc: 'Every payment, escrow hold, and refund is logged in real time under Your Account & Orders.' }
    ],
    ctaLabel: 'Go to Your Dashboard',
    ctaPage: 'dashboard'
  },
  currency: {
    badge: 'Import & Pricing Tool',
    title: 'Bold.ng Currency Converter',
    subtitle: 'Quickly estimate Naira (NGN) equivalents when sourcing international inventory from China, the US, or the UK.',
    isCurrencyTool: true,
    highlights: [
      { title: 'Built for Import Merchants', desc: 'Calculate landed product costs in Naira before listing imported electronics, fashion, or accessories on Bold.ng.' },
      { title: 'Indicative Market Rates', desc: 'Adjust the exchange rate field anytime to match your bank, domiciliary card, or supplier settlement rate.' }
    ],
    ctaLabel: 'List a Product on Bold.ng',
    ctaPage: 'addproduct'
  },
  shipping: {
    badge: 'Logistics & Fulfillment',
    title: 'Shipping Rates & Delivery Policies',
    subtitle: 'Transparent delivery timelines across Lagos and all 36 states in Nigeria.',
    highlights: [
      { title: 'Same-Day & Next-Day Lagos Delivery', desc: 'Orders within Ikeja, Lekki, Victoria Island, Yaba, Surulere, and Mainland hubs typically arrive within 24â€“48 hours.' },
      { title: 'Nationwide Interstate Dispatch', desc: 'Deliveries to Abuja, Port Harcourt, Ibadan, Enugu, Kano, and other states arrive within 2â€“5 business days via vetted courier partners.' },
      { title: 'Solo Seller Pickup & Direct Delivery', desc: 'For Solo Seller listings, agree on delivery fees or safe public meetup locations directly with the seller via WhatsApp.' }
    ],
    ctaLabel: 'Browse Ready-to-Ship Items',
    ctaPage: 'marketplace'
  },
  returns: {
    badge: 'Buyer Confidence',
    title: 'Returns & Replacements',
    subtitle: 'Clear resolution rules if an Escrow order arrives damaged, defective, or different from its listing.',
    highlights: [
      { title: '48-Hour Inspection Window', desc: 'Upon receiving a Verified Merchant order, inspect your item within 48 hours before funds are released from Escrow.' },
      { title: 'Eligible Return Reasons', desc: 'Wrong item delivered, transit damage, missing accessories, or items materially different from the seller description qualify for return or replacement.' },
      { title: 'Keep Evidence Handy', desc: 'Record a quick unboxing video or snap clear photos upon delivery to speed up dispute resolution.' }
    ],
    ctaLabel: 'View Your Orders',
    ctaPage: 'dashboard'
  },
  support: {
    badge: '24/7 Customer Care',
    title: 'Help Center & Support',
    subtitle: 'Need help with an Escrow order, merchant verification, or account setup? Our Lagos support desk is ready.',
    highlights: [
      { title: 'WhatsApp Live Support Desk', desc: 'Chat directly with a Bold.ng support specialist for fast assistance with active orders or vendor onboarding.' },
      { title: 'Email Support & Disputes', desc: 'Reach our resolution team at support@thebold.com.ng with your Order ID or registered email address.' },
      { title: 'Safety Reminder', desc: 'Bold.ng staff will NEVER ask for your password, PIN, or OTP via phone call or WhatsApp.' }
    ],
    ctaLabel: 'Back to Marketplace',
    ctaPage: 'marketplace'
  }
};

const QUICK_LINKS = [
  { id: 'about', label: 'About Bold NG' },
  { id: 'escrow', label: 'Bold Escrow Secure' },
  { id: 'policies', label: 'Policies & Trust' },
  { id: 'shipping', label: 'Shipping & Delivery' },
  { id: 'returns', label: 'Returns & Replacements' },
  { id: 'brand', label: 'Brand Protection' },
  { id: 'advertise', label: 'Advertise Products' },
  { id: 'affiliate', label: 'Affiliate Program' },
  { id: 'currency', label: 'Currency Converter' },
  { id: 'support', label: 'Help Center & Support' },
];

export default function InfoPage({ setCurrentPage }) {
  const { slug } = useParams();
  const activeKey = INFO_CONTENT[slug] ? slug : 'about';
  const data = INFO_CONTENT[activeKey];

  const [amount, setAmount] = useState('100');
  const [currency, setCurrency] = useState('USD');
  const [customRate, setCustomRate] = useState('1650');

  const defaultRates = { USD: '1650', GBP: '2100', EUR: '1780', CNY: '228' };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [slug]);

  const handleCurrencyChange = (newCurr) => {
    setCurrency(newCurr);
    setCustomRate(defaultRates[newCurr] || '1650');
  };

  const convertedNaira = (parseFloat(amount || '0') * parseFloat(customRate || '0')).toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      {/* TOP NAVY HERO BANNER */}
      <div className="bg-[#0B132B] text-white border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <button
            onClick={() => setCurrentPage('home')}
            className="text-xs font-bold text-[#FF5A00] hover:underline uppercase tracking-wider mb-4 inline-flex items-center gap-1 cursor-pointer"
          >
            &larr; Back to Home
          </button>
          <div className="inline-block bg-[#FF5A00]/20 text-[#FF5A00] border border-[#FF5A00]/40 text-[11px] font-black uppercase tracking-widest px-3 py-1 rounded-full mb-3 ml-3">
            {data.badge}
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
            {data.title}
          </h1>
          <p className="mt-3 text-slate-300 text-sm sm:text-base max-w-2xl leading-relaxed">
            {data.subtitle}
          </p>
        </div>
      </div>

      {/* MAIN CONTENT + SIDEBAR */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* LEFT SIDEBAR NAVIGATION */}
        <aside className="lg:col-span-1">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm sticky top-24">
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-400 px-3 mb-2">
              Bold.ng Information
            </h2>
            <nav className="space-y-1">
              {QUICK_LINKS.map((item) => {
                const isActive = item.id === activeKey;
                return (
                  <button
                    key={item.id}
                    onClick={() => setCurrentPage(`footer-${item.id}`)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                      isActive
                        ? 'bg-[#0B132B] text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B132B]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* RIGHT CONTENT PANEL */}
        <main className="lg:col-span-3 space-y-6">
          {/* INTERACTIVE NAIRA CURRENCY CONVERTER (SHOWN ON CURRENCY PAGE) */}
          {data.isCurrencyTool && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h2 className="text-lg font-black text-[#0B132B] mb-4">
                Live Supplier Cost Estimator (Foreign Currency &rarr; NGN)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Amount</label>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 focus:outline-none focus:border-[#FF5A00]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Currency</label>
                  <select
                    value={currency}
                    onChange={(e) => handleCurrencyChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 bg-white focus:outline-none focus:border-[#FF5A00]"
                  >
                    <option value="USD">USD ($) - US Dollar</option>
                    <option value="CNY">CNY (Â¥) - Chinese Yuan</option>
                    <option value="GBP">GBP (Â£) - British Pound</option>
                    <option value="EUR">EUR (â‚¬) - Euro</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Rate (₦ per 1 {currency})</label>
                  <input
                    type="number"
                    value={customRate}
                    onChange={(e) => setCustomRate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 focus:outline-none focus:border-[#FF5A00]"
                  />
                </div>
              </div>
              <div className="mt-5 p-4 rounded-xl bg-[#0B132B] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs uppercase tracking-wider text-slate-300 font-bold">Estimated Naira Value</span>
                <span className="text-2xl font-black text-[#FF5A00]">₦{convertedNaira}</span>
              </div>
            </div>
          )}

          {/* INFORMATION CARDS */}
          <div className="space-y-4">
            {data.highlights.map((block, idx) => (
              <div key={idx} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <div className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-lg bg-[#FF5A00]/10 text-[#FF5A00] font-black text-xs flex items-center justify-center shrink-0 mt-0.5">
                    0{idx + 1}
                  </span>
                  <div>
                    <h3 className="text-base font-black text-[#0B132B]">{block.title}</h3>
                    <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{block.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* BOTTOM ACTION BANNER */}
          <div className="bg-[#0B132B] rounded-2xl p-6 sm:p-8 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-black">Ready to take the next step on Bold.ng?</h3>
              <p className="text-xs text-slate-300 mt-1">
                Explore escrow-protected deals or start listing your products across Nigeria.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => setCurrentPage(data.ctaPage)}
                className="bg-[#FF5A00] hover:bg-[#e04f00] text-white text-xs font-black uppercase tracking-wider px-5 py-3 rounded-xl transition cursor-pointer"
              >
                {data.ctaLabel} &rarr;
              </button>
              <a
                href="https://wa.me/2348000000000?text=Hello%20Bold.ng%20Support%2C%20I%20have%20an%20inquiry."
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-4 py-3 rounded-xl transition"
              >
                WhatsApp Support
              </a>
           <a
             href="mailto:support@thebold.com.ng?subject=Bold.ng%20Support%20Request"
             className="bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-4 py-3 rounded-xl transition"
           >
             Email Support
           </a>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}


