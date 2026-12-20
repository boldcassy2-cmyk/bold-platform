import React, { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ShieldCheck, Store, User, MapPin, Copy, Check, ArrowLeft, Share2 } from 'lucide-react';

const toSlug = (str = '') =>
  String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export default function Storefront({ items = [], mode = 'merchant' }) {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const decodedSlug = decodeURIComponent(slug || '').toLowerCase();

  const storeItems = useMemo(() => {
    return (items || []).filter((item) => {
      if (!item) return false;
      const status = String(item.status || 'Active').toLowerCase();
      if (status !== 'active' && status !== 'approved') return false;

      const sId = String(item.sellerId || item.merchantId || item.ownerUid || '').toLowerCase();
      const sSlug = toSlug(item.storeSlug || item.sellerName || '');
      return sId === decodedSlug || (sSlug && sSlug === decodedSlug);
    });
  }, [items, decodedSlug]);

  const firstItem = storeItems[0];
  const isMerchant = mode === 'merchant' || firstItem?.sellerType === 'merchant';
  const storeName = firstItem?.sellerName || (isMerchant ? 'Verified Merchant Store' : 'Seller Profile');
  const storeLocation = firstItem?.area || firstItem?.location || 'Lagos, Nigeria';
  const storeUrl = window.location.href;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(storeUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      alert('Copy this link: ' + storeUrl);
    }
  };

  const handleWhatsAppShare = () => {
    const text = encodeURIComponent(`Check out ${storeName} on Bold.ng: ${storeUrl}`);
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="min-h-screen bg-[#070B19] text-white pb-16">
      {/* Top Banner */}
      <div className="bg-[#0B132B] border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <button
            onClick={() => navigate('/marketplace')}
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-white mb-5"
          >
            <ArrowLeft size={14} /> Back to Marketplace
          </button>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#FF5A00] flex items-center justify-center shrink-0 shadow-lg">
                {isMerchant ? <Store size={30} className="text-white" /> : <User size={30} className="text-white" />}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{storeName}</h1>
                  {isMerchant ? (
                    <span className="inline-flex items-center gap-1 bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[11px] font-black px-2.5 py-0.5 rounded-full">
                      <ShieldCheck size={13} /> Verified Merchant • Escrow Protected
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 bg-slate-800 text-slate-300 border border-slate-700 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                      Classifieds Seller • Direct Chat
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 mt-2">
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={13} className="text-[#FF5A00]" /> {storeLocation}
                  </span>
                  <span>{storeItems.length} Active Listing{storeItems.length === 1 ? '' : 's'}</span>
                </div>
              </div>
            </div>

            {/* Share Buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyLink}
                className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-colors"
              >
                {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                {copied ? 'Link Copied!' : 'Copy Store Link'}
              </button>
              <button
                onClick={handleWhatsAppShare}
                className="inline-flex items-center gap-2 bg-[#FF5A00] hover:bg-[#e55000] text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-colors"
              >
                <Share2 size={14} /> Share
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Product Grid */}
      <div className="max-w-6xl mx-auto px-4 pt-8">
        {storeItems.length === 0 ? (
          <div className="bg-[#0B132B] border border-slate-800 rounded-2xl p-10 text-center">
            <p className="text-lg font-bold text-white">No active products found for this store yet.</p>
            <p className="text-xs text-slate-400 mt-2">
              Check the store link or browse other verified sellers on Bold.ng.
            </p>
            <button
              onClick={() => navigate('/marketplace')}
              className="mt-5 bg-[#FF5A00] hover:bg-[#e55000] text-white text-xs font-black px-5 py-2.5 rounded-xl"
            >
              Browse Marketplace
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-4">
            {storeItems.map((item) => (
              <div
                key={item.id}
                onClick={() => navigate(`/product/${item.id}`)}
                className="bg-[#0B132B] border border-slate-800 hover:border-[#FF5A00] rounded-2xl overflow-hidden cursor-pointer transition-all flex flex-col"
              >
                <div className="aspect-square bg-slate-900 overflow-hidden relative">
                  <img
                    src={item.img || (item.images && item.images[0]) || ''}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                  {item.condition && (
                    <span className="absolute top-2 left-2 bg-black/70 text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                      {item.condition}
                    </span>
                  )}
                </div>
                <div className="p-3 flex flex-col flex-1 justify-between">
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-white line-clamp-2">{item.title}</h3>
                    <p className="text-[11px] text-slate-400 mt-1">{item.category}</p>
                  </div>
                  <p className="text-[#FF5A00] font-black text-base mt-3">
                    {`\u20A6${Number(item.price || 0).toLocaleString('en-NG')}`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
