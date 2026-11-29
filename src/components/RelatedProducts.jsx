import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingBag, MapPin } from 'lucide-react';

export default function RelatedProductsCarousel({ currentItem, allItems = [], title = "Customers also viewed" }) {
  const navigate = useNavigate();

  if (!currentItem || !allItems.length) return null;

  // Algorithm: Find items in the same category, exclude the current item, limit to 8 results
  const relatedItems = allItems
    .filter(item => 
      item.category === currentItem.category && 
      item.id !== currentItem.id && 
      item.docId !== currentItem.docId
    )
    .slice(0, 8);

  if (relatedItems.length === 0) return null;

  const handleSelect = (item) => {
    if (item.listing_type === 'classified') {
      navigate(`/chat/${item.merchantId || item.ownerUid}?item=${item.id}`);
    } else {
      // For retail items, you might route them back to the marketplace or a dedicated product page
      navigate('/marketplace');
    }
  };

  return (
    <div className="w-full mt-8 pt-8 border-t border-slate-800">
      <h3 className="text-lg font-black text-white mb-4 uppercase tracking-wider flex items-center gap-2">
        <span className="text-[#FF5A00]">✨</span> {title}
      </h3>
      
      {/* Horizontal Scroll Container */}
      <div className="flex overflow-x-auto gap-4 pb-4 snap-x snap-mandatory hide-scrollbar" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
        {relatedItems.map((item) => (
          <div 
            key={item.id || item.docId} 
            onClick={() => handleSelect(item)}
            className="flex-none w-48 bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden snap-start cursor-pointer hover:border-[#FF5A00] transition-colors group shadow-lg"
          >
            {/* Image Thumbnail */}
            <div className="h-32 bg-slate-800 flex items-center justify-center overflow-hidden relative">
              {item.img && item.img !== '📦' ? (
                <img src={item.img} alt={item.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
              ) : (
                <span className="text-4xl">📦</span>
              )}
              {/* Badge */}
              <div className="absolute top-2 right-2 px-2 py-1 rounded bg-slate-900/80 backdrop-blur text-[9px] font-black uppercase tracking-wider border border-slate-700">
                {item.listing_type === 'classified' ? (
                  <span className="text-blue-400 flex items-center gap-1"><MapPin size={10} /> Local</span>
                ) : (
                  <span className="text-[#FF5A00] flex items-center gap-1"><ShoppingBag size={10} /> Retail</span>
                )}
              </div>
            </div>
            
            {/* Product Details */}
            <div className="p-3">
              <h4 className="text-xs font-bold text-white truncate mb-1 group-hover:text-[#FF5A00] transition-colors">
                {item.title}
              </h4>
              <p className="text-sm font-black text-white">
                ₦{Number(item.price).toLocaleString()}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}