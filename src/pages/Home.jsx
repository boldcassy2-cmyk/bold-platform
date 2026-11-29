import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      {/* Quick Categories Bar */}
      <div className="bg-white border-b border-slate-200 overflow-x-auto scrollbar-hide shadow-sm">
        <div className="flex gap-8 p-4 max-w-7xl mx-auto min-w-max justify-center">
          <button onClick={() => navigate('/marketplace')} className="flex flex-col items-center gap-2 text-slate-600 hover:text-[#FF5A00] transition-colors cursor-pointer">
            <span className="text-2xl">🛍️</span>
            <span className="text-xs font-bold">All Departments</span>
          </button>
          <button onClick={() => navigate('/marketplace')} className="flex flex-col items-center gap-2 text-slate-600 hover:text-[#FF5A00] transition-colors cursor-pointer">
            <span className="text-2xl">📱</span>
            <span className="text-xs font-bold">Phones & Tech</span>
          </button>
          <button onClick={() => navigate('/marketplace')} className="flex flex-col items-center gap-2 text-slate-600 hover:text-[#FF5A00] transition-colors cursor-pointer">
            <span className="text-2xl">👕</span>
            <span className="text-xs font-bold">Fashion & Wear</span>
          </button>
          <button onClick={() => navigate('/marketplace')} className="flex flex-col items-center gap-2 text-slate-600 hover:text-[#FF5A00] transition-colors cursor-pointer">
            <span className="text-2xl">💻</span>
            <span className="text-xs font-bold">Computing</span>
          </button>
          <button onClick={() => navigate('/escrow')} className="flex flex-col items-center gap-2 text-slate-600 hover:text-green-600 transition-colors cursor-pointer">
            <span className="text-2xl">🛡️</span>
            <span className="text-xs font-bold">Escrow Protected</span>
          </button>
          <button onClick={() => navigate('/marketplace')} className="flex flex-col items-center gap-2 text-slate-600 hover:text-blue-600 transition-colors cursor-pointer">
            <span className="text-2xl">⭐</span>
            <span className="text-xs font-bold">Verified Stores</span>
          </button>
        </div>
      </div>

      {/* Main Hero Section */}
      <div className="bg-[#0B132B] text-white py-20 px-4 text-center border-b-4 border-[#FF5A00]">
        <h1 className="text-4xl md:text-6xl font-black mb-6 tracking-tight">
          Nigeria's High-Trust<br />Multi-Vendor Marketplace
        </h1>
        <p className="text-slate-300 mb-10 max-w-2xl mx-auto text-lg leading-relaxed">
          Shop securely with Escrow Protection &amp; verified vendors. Experience zero-scam online shopping, instant storefront creation, and lightning-fast delivery across Nigeria.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-4 max-w-xl mx-auto">
          <button onClick={() => navigate('/marketplace')} className="flex-1 bg-[#FF5A00] text-white px-8 py-4 rounded-xl font-black text-lg hover:bg-orange-600 shadow-lg shadow-orange-500/30 transition-all transform hover:-translate-y-1 cursor-pointer">
            🛒 Shop Marketplace
          </button>
          <button onClick={() => navigate('/signup')} className="flex-1 bg-white text-[#0B132B] px-8 py-4 rounded-xl font-black text-lg hover:bg-slate-100 shadow-lg transition-all transform hover:-translate-y-1 cursor-pointer">
            🚀 Become a Merchant
          </button>
        </div>
      </div>

      {/* BOLD.NG VISION & FUTURE HQ SHOWCASE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-4">
        <div className="bg-[#0D152D] border border-white/[0.06] rounded-[2.5rem] p-6 sm:p-10 shadow-2xl grid grid-cols-1 lg:grid-cols-2 gap-10 items-center relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-72 h-72 bg-[#FF5A00]/15 blur-[100px] rounded-full pointer-events-none"></div>

          {/* Left: Vision Copy */}
          <div className="space-y-5 relative z-10 text-left">
            <span className="inline-block text-[11px] font-black uppercase tracking-widest text-[#FF5A00] bg-[#FF5A00]/10 border border-[#FF5A00]/25 px-3.5 py-1.5 rounded-full">
              Our Vision • Built for Nigeria
            </span>

            <h2 className="text-3xl sm:text-4xl font-black text-white leading-tight tracking-tight">
              Building the Future of Safe Commerce in Nigeria
            </h2>

            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Bold.ng brings two worlds under one roof: <strong className="text-white">Escrow-protected Verified Merchants</strong> and <strong className="text-white">Direct-Contact Solo Sellers &amp; Artisans</strong>. Our planned flagship headquarters represents our long-term commitment to trust, fast fulfillment hubs, and empowering local businesses nationwide.
            </p>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="bg-[#060B19] border border-white/[0.05] p-4 rounded-2xl">
                <p className="text-[#FF5A00] font-black text-lg">100% Escrow</p>
                <p className="text-xs text-slate-400 mt-0.5">Protected Merchant Orders</p>
              </div>
              <div className="bg-[#060B19] border border-white/[0.05] p-4 rounded-2xl">
                <p className="text-emerald-400 font-black text-lg">Direct P2P</p>
                <p className="text-xs text-slate-400 mt-0.5">Zero Middleman for Solo Sellers</p>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/marketplace')}
                className="bg-[#FF5A00] hover:bg-[#e05000] text-white font-black text-xs uppercase tracking-wider px-6 py-3.5 rounded-xl shadow-[0_4px_20px_rgba(255,90,0,0.35)] transition-all cursor-pointer"
              >
                Explore the Marketplace →
              </button>
            </div>
          </div>

          {/* Right: Dream HQ Image */}
          <div className="relative z-10">
            <div className="rounded-[2rem] overflow-hidden border border-white/10 shadow-2xl bg-[#060B19]">
              <img
                src="/bold-hq.jpg"
                alt="Bold.ng Future Headquarters Concept"
                className="w-full h-auto object-cover hover:scale-[1.02] transition-transform duration-700"
              />
            </div>
            <p className="text-[11px] text-slate-400 text-center mt-3 font-medium">
              Architectural concept of the future Bold.ng Corporate Headquarters
            </p>
          </div>
        </div>
      </section>

      {/* Auth Prompt Section */}
      <div className="max-w-4xl mx-auto py-16 px-4 text-center">
        <h2 className="text-2xl font-black text-slate-900 mb-2">Sign in for the best experience</h2>
        <p className="text-slate-500 mb-8">Access personalized orders, track escrow payments, and manage your store.</p>
        <button onClick={() => navigate('/signup')} className="bg-slate-900 text-white px-10 py-3 rounded-xl font-bold hover:bg-slate-800 transition-colors shadow-md cursor-pointer">
          Sign In / Register Securely
        </button>
        <p className="text-xs font-bold text-green-600 mt-4 flex items-center justify-center gap-1">
          <span className="text-sm">🛡️</span> Protected by Bold.ng Trust Protocol
        </p>
      </div>

      {/* Empty State / Catalog Prompt */}
      <div className="max-w-7xl mx-auto px-4 text-center bg-white border border-slate-200 rounded-3xl py-16 shadow-sm">
        <span className="text-5xl block mb-4">🛍️</span>
        <h2 className="text-2xl font-black text-slate-900 mb-2">Standard Marketplace Catalog</h2>
        <p className="text-slate-500 mb-6">Explore live products from Verified Merchants and Solo Sellers across Nigeria.</p>
        <button onClick={() => navigate('/marketplace')} className="text-[#FF5A00] font-bold hover:underline cursor-pointer">
          Browse Live Marketplace 🚀
        </button>
      </div>
    </div>
  );
}