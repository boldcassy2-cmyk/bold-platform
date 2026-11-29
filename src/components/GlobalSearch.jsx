import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ShoppingBag, MapPin, X } from 'lucide-react';

export default function GlobalSearch({ items = [] }) {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const searchRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter items across both Retail and Classified categories
  const searchResults = items.filter(item => {
    if (!searchTerm.trim()) return false;
    const query = searchTerm.toLowerCase();
    const titleMatch = item.title?.toLowerCase().includes(query);
    const categoryMatch = item.category?.toLowerCase().includes(query);
    const descMatch = item.description?.toLowerCase().includes(query);
    return titleMatch || categoryMatch || descMatch;
  });

  const retailResults = searchResults.filter(item => item.listing_type !== 'classified');
  const classifiedResults = searchResults.filter(item => item.listing_type === 'classified');

  const handleSelectResult = (item) => {
    setIsOpen(false);
    setSearchTerm('');
    if (item.listing_type === 'classified') {
      navigate(`/chat/${item.merchantId || item.ownerUid}?item=${item.id}`);
    } else {
      navigate('/marketplace');
    }
  };

  return (
    <div className="relative w-full max-w-xl" ref={searchRef}>
      {/* Search Input Bar */}
      <div className="relative flex items-center">
        <Search className="absolute left-4 text-slate-400" size={18} />
        <input
          type="text"
          placeholder="Search products, retail stores, or local ads..."
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          className="w-full pl-11 pr-10 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF5A00] focus:border-transparent transition-all shadow-inner"
        />
        {searchTerm && (
          <button 
            onClick={() => { setSearchTerm(''); setIsOpen(false); }}
            className="absolute right-3 text-slate-400 hover:text-white"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Live Dropdown Results */}
      {isOpen && searchTerm.trim() && (
        <div className="absolute left-0 right-0 mt-2 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl max-h-96 overflow-y-auto z-50 divide-y divide-slate-800">
          
          {/* If no results match */}
          {searchResults.length === 0 ? (
            <div className="p-6 text-center text-slate-400 text-sm">
              No listings found for "<span className="text-white font-bold">{searchTerm}</span>"
            </div>
          ) : (
            <div className="p-2 space-y-4">
              
              {/* SECTION A: Retail Stores (Amazon Model) */}
              {retailResults.length > 0 && (
                <div>
                  <div className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-[#FF5A00] flex items-center gap-1.5">
                    <ShoppingBag size={12} /> Retail Store Items ({retailResults.length})
                  </div>
                  <div className="mt-1 space-y-1">
                    {retailResults.map(item => (
                      <div
                        key={item.id}
                        onClick={() => handleSelectResult(item)}
                        className="flex items-center gap-3 p-2.5 hover:bg-slate-800/80 rounded-xl cursor-pointer transition-colors group"
                      >
                        <div className="w-10 h-10 bg-slate-800 rounded-lg flex items-center justify-center text-lg shrink-0 overflow-hidden">
                          {item.img && item.img !== '📦' ? (
                            <img src={item.img} alt="" className="w-full h-full object-cover" />
                          ) : (
                            item.img || '📦'
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-white truncate group-hover:text-[#FF5A00] transition-colors">{item.title}</h4>
                          <p className="text-[11px] text-slate-400">₦{Number(item.price).toLocaleString()} • <span className="text-[#FF5A00]">Escrow Protected</span></p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SECTION B: Local Classifieds (Jiji Model) */}
              {classifiedResults.length > 0 && (
                <div>
                  <div className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-blue-400 flex items-center gap-1.5">
                    <MapPin size={12} /> Local Classified Ads ({classifiedResults.length})
                  </div>
                  <div className="mt-1 space-y-1">
                    {classifiedResults.map(item => (
                      <div
                        key={item.id}
                        onClick={() => handleSelectResult(item)}
                        className="flex items-center gap-3 p-2.5 hover:bg-slate-800/80 rounded-xl cursor-pointer transition-colors group"
                      >
                        <div className="w-10 h-10 bg-slate-800 rounded-lg flex items-center justify-center text-lg shrink-0 overflow-hidden">
                          {item.img && item.img !== '📦' ? (
                            <img src={item.img} alt="" className="w-full h-full object-cover" />
                          ) : (
                            item.img || '📦'
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-white truncate group-hover:text-blue-400 transition-colors">{item.title}</h4>
                          <p className="text-[11px] text-slate-400">₦{Number(item.price).toLocaleString()} • <span className="text-blue-400">{item.location || 'Local'}</span></p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          )}
        </div>
      )}
    </div>
  );
}