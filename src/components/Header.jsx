import React, { useState } from 'react';
import { ShoppingCart, Search, Menu, X, User, MapPin, ChevronDown } from 'lucide-react';

export default function Header({ user, onOpenAuth, cartCount = 0 }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    console.log("Searching for:", searchQuery);
    // Add your search routing or filtering logic here
  };

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm w-full">
      {/* 1. Motion Premium Advert Ticker */}
      <div className="bg-gradient-to-r from-amber-600 via-orange-500 to-amber-600 text-white text-xs sm:text-sm py-1.5 px-4 overflow-hidden whitespace-nowrap">
        <div className="inline-block animate-marquee font-medium">
          🚀 Welcome to Bold.ng A-Z Global Marketplace Hub — Verified CAC Stores, Escrow Protection & Instant Global Wholesale Fulfillment! &nbsp;&nbsp;&bull;&nbsp;&nbsp; Free delivery on selected bulk orders today!
        </div>
      </div>

      {/* 2. Main Header Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        
        {/* Brand Logo */}
        <div className="flex items-center gap-3">
          <a href="/" className="text-2xl font-black tracking-tight text-gray-900 flex items-center gap-1">
            <img src="/bold-logo.png" alt="Bold.ng" className="w-8 h-8 rounded-lg object-cover shrink-0" /><span>Bold<span className="text-orange-600">.ng</span></span>
          </a>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="flex-1 max-w-xl hidden md:flex items-center">
          <div className="relative w-full">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-400">
              <Search size={18} />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, brands, A-Z departments, or solo sellers..."
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-full text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white transition-all"
            />
          </div>
        </form>

        {/* Right Action Icons & Profile Info */}
        <div className="flex items-center gap-4 sm:gap-6">
          {user ? (
            /* Logged-in User Profile & Location Map */
            <div className="hidden lg:flex items-center gap-3 bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-full">
              {user.photoURL ? (
                <img src={user.photoURL} alt="Profile" className="w-8 h-8 rounded-full object-cover border" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-orange-600 text-white flex items-center justify-center font-bold text-sm">
                  {user.name ? user.name.charAt(0).toUpperCase() : <User size={16} />}
                </div>
              )}
              <div className="text-left">
                <p className="text-xs font-bold text-gray-800 truncate max-w-[100px]">{user.name || "User"}</p>
                <div className="flex items-center text-[10px] text-gray-500 gap-0.5">
                  <MapPin size={10} className="text-orange-600" />
                  <span>{user.location || "Nigeria"}</span>
                </div>
              </div>
            </div>
          ) : null}

          {/* Basket / Cart Icon */}
          <a href="/basket" className="relative p-2 text-gray-700 hover:text-orange-600 transition-colors">
            <ShoppingCart size={24} />
            {cartCount > 0 && (
              <span className="absolute top-0 right-0 bg-orange-600 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center shadow-md">
                {cartCount}
              </span>
            )}
          </a>

          {/* Hamburger Menu Toggle */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="p-2 text-gray-700 hover:text-orange-600 focus:outline-none transition-colors"
            aria-label="Toggle Menu"
          >
            {isMenuOpen ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>
      </div>

      {/* Mobile Search Bar Row */}
      <div className="px-4 pb-3 md:hidden">
        <form onSubmit={handleSearch} className="relative w-full">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-400">
            <Search size={18} />
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products or stores..."
            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-full text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </form>
      </div>

      {/* 3. Hamburger Menu Dropdown / Drawer */}
      {isMenuOpen && (
        <div className="absolute top-full left-0 w-full bg-white border-t border-gray-100 shadow-xl py-6 px-6 max-h-[85vh] overflow-y-auto transition-all animate-fadeIn">
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* User Account / Auth Section inside Menu */}
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              {user ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-orange-600 text-white flex items-center justify-center font-bold text-lg">
                      {user.name ? user.name.charAt(0).toUpperCase() : <User size={22} />}
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900">{user.name}</h4>
                      <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                        <MapPin size={12} className="text-orange-600" /> {user.location || "Location active"}
                      </p>
                    </div>
                  </div>
                  <div className="pt-2 flex flex-col gap-2">
                    <a href="/dashboard" className="w-full py-2 bg-orange-600 text-white text-center rounded-lg text-sm font-semibold hover:bg-orange-700 transition">
                      My Dashboard
                    </a>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 text-center">
                  <p className="text-sm font-medium text-gray-700">Access your merchant or buyer account</p>
                  <button
                    onClick={() => { setIsMenuOpen(false); onOpenAuth(); }}
                    className="w-full py-2.5 bg-orange-600 text-white rounded-xl font-bold text-sm hover:bg-orange-700 shadow-sm transition"
                  >
                    🔑 Login / Sign Up
                  </button>
                </div>
              )}
            </div>

            {/* A-Z Product Categories */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">A-Z Departments</h3>
              <ul className="space-y-2 text-sm font-medium text-gray-700">
                <li><a href="/department/phones-tech" className="hover:text-orange-600 flex items-center gap-2">📱 Phones & Tech</a></li>
                <li><a href="/department/fashion" className="hover:text-orange-600 flex items-center gap-2">👕 Fashion & Wear (Streetwear)</a></li>
                <li><a href="/department/computing" className="hover:text-orange-600 flex items-center gap-2">💻 Computing & Gadgets</a></li>
                <li><a href="/department/escrow" className="hover:text-orange-600 flex items-center gap-2">🛡️ Escrow Protected Goods</a></li>
                <li><a href="/department/cac-stores" className="hover:text-orange-600 flex items-center gap-2">⭐ CAC Verified Stores</a></li>
              </ul>
            </div>

            {/* Platform Programs & Links */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Programs & Hub</h3>
              <ul className="space-y-2 text-sm font-medium text-gray-700">
                <li><a href="/discover-stores" className="hover:text-orange-600">🛒 Discover Stores</a></li>
                <li><a href="/promotions" className="hover:text-orange-600">📈 Promotions & Ads</a></li>
                <li><a href="/escrow-vault" className="hover:text-orange-600">🛡️ Escrow Vault Services</a></li>
                <li><a href="/activity-monitor" className="hover:text-orange-600">📡 Activity Monitor</a></li>
              </ul>
            </div>

          </div>
        </div>
      )}
    </header>
  );
}