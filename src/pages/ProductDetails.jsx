import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import {
  ArrowLeft,
  MapPin,
  ShieldCheck,
  ShoppingCart,
  MessageSquare,
  Phone,
  UserCheck,
  Package,
  CheckCircle2,
  Tag,
  Share2,
  Copy,
  Check,
  Store,
  Minus,
  Plus
} from 'lucide-react';

export default function ProductDetails({
  items = [],
  onAddToCart,
  onTriggerCheckout,
  currentUser
}) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(
    () => items.find((item) => item.id === id || item.docId === id) || null
  );
  const [loading, setLoading] = useState(!product);
  const [quantity, setQuantity] = useState(1);
  const [copied, setCopied] = useState(false);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [sellerContact, setSellerContact] = useState({ whatsapp: '', phone: '' });

  useEffect(() => {
    setQuantity(1);
    const found = items.find((item) => item.id === id || item.docId === id);
    if (found) {
      setProduct(found);
      setLoading(false);
      return;
    }

    let active = true;
    async function fetchSingleProduct() {
      if (!db || !id) {
        if (active) setLoading(false);
        return;
      }
      try {
        const snap = await getDoc(doc(db, 'products', id));
        if (active && snap.exists()) {
          setProduct({ id: snap.id, docId: snap.id, ...snap.data() });
        }
      } catch (err) {
        console.error('Error loading product details:', err);
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchSingleProduct();
    return () => {
      active = false;
    };
  }, [id, items]);

  // Fallback: Load Seller's Live WhatsApp / Phone if missing on the product
  useEffect(() => {
    const sId = product?.sellerId || product?.merchantId || product?.ownerUid;
    if (!db || !sId) return;
    if (product?.whatsapp || product?.phone) return;

    let active = true;
    async function loadSellerContact() {
      try {
        const userSnap = await getDoc(doc(db, 'users', sId));
        if (active && userSnap.exists()) {
          const data = userSnap.data() || {};
          const profile = data.sellerProfile || {};
          setSellerContact({
            whatsapp: profile.whatsapp || data.whatsapp || '',
            phone: profile.phone || data.phone || ''
          });
        }
      } catch (err) {
        console.error('Could not fetch seller contact:', err);
      }
    }

    loadSellerContact();
    return () => {
      active = false;
    };
  }, [product]);

  const relatedItems = useMemo(() => {
    if (!product || !items.length) return [];
    const currentId = product.id || product.docId;
    return items
      .filter(
        (i) =>
          (i.id || i.docId) !== currentId &&
          i.category &&
          i.category === product.category
      )
      .slice(0, 3);
  }, [items, product]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-3xl px-8 py-10 text-center shadow-sm">
          <Package size={40} className="mx-auto text-[#FF5A00] animate-pulse mb-3" />
          <p className="text-sm font-bold text-[#0B132B]">Loading product details...</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-10 max-w-md w-full text-center shadow-sm space-y-4">
          <Package size={48} className="mx-auto text-slate-300" />
          <h2 className="text-2xl font-black text-[#0B132B]">Listing Not Found</h2>
          <p className="text-sm text-slate-500">
            This product may have been sold or removed by the seller.
          </p>
          <button
            type="button"
            onClick={() => navigate('/marketplace')}
            className="bg-[#FF5A00] hover:bg-[#e05000] text-white text-xs font-black uppercase tracking-wider px-6 py-3.5 rounded-xl cursor-pointer transition-colors"
          >
            Back to Marketplace
          </button>
        </div>
      </div>
    );
  }

  const isSolo = product.sellerType === 'solo';
  const displayLocation = product.area || product.location || 'Nigeria';
  const rawImages = Array.isArray(product.images) ? product.images : [];
  const fallbackImg = product.img || product.image || product.mediaUrl || '';
  const allMediaUrls = [...rawImages, fallbackImg]
    .filter((u) => typeof u === 'string' && u.startsWith('http'));
  const uniquePhotos = Array.from(new Set(allMediaUrls))
    .filter((u) => !u.toLowerCase().match(/\.(mp4|mov|webm)(\?|$)/) && !u.includes('/video/upload/'))
    .slice(0, 5);

  const explicitVideo =
    (typeof product.videoUrl === 'string' && product.videoUrl.startsWith('http') && product.videoUrl) ||
    allMediaUrls.find((u) => u.toLowerCase().match(/\.(mp4|mov|webm)(\?|$)/) || u.includes('/video/upload/')) ||
    '';

  const mediaItems = [
    ...uniquePhotos.map((url) => ({ type: 'image', url })),
    ...(explicitVideo ? [{ type: 'video', url: explicitVideo }] : [])
  ];

  const safeIndex = activeMediaIndex < mediaItems.length ? activeMediaIndex : 0;
  const currentMedia = mediaItems[safeIndex] || null;
  const hasMedia = Boolean(currentMedia);
  const isVideo = currentMedia?.type === 'video';
  const mediaUrl = currentMedia?.url || '';
  const sellerId = product.sellerId || product.merchantId || product.ownerUid;
  const sellerName =
    product.sellerName || (isSolo ? 'Bold.ng Solo Seller' : 'Verified Bold.ng Merchant');

  // Clean Nigerian WhatsApp / Phone formatting (prioritize saved sellerProfile first)
  const rawPhone = (
    sellerContact.whatsapp ||
    product.whatsapp ||
    product.sellerWhatsapp ||
    sellerContact.phone ||
    product.phone ||
    product.sellerPhone ||
    ''
  ).replace(/\D/g, '');

  const formattedWa =
    rawPhone.startsWith('2340') && rawPhone.length === 14
      ? `234${rawPhone.slice(4)}`
      : rawPhone.startsWith('0') && rawPhone.length === 11
      ? `234${rawPhone.slice(1)}`
      : rawPhone.length === 10
      ? `234${rawPhone}`
      : rawPhone;

  const whatsappLink = formattedWa.length >= 10 && formattedWa.length <= 15
    ? `https://wa.me/${formattedWa}?text=${encodeURIComponent(
        `Hello, I saw your listing "${product.title}" on Bold.ng and I'm interested.`
      )}`
    : null;

  // Universal Share Links
  const shareUrl = (() => {
    const base = `https://thebold.com.ng/product/${product.id || product.docId}`;
    if (currentUser?.uid && Number(product.affiliateCommission || 0) > 0) {
      return `${base}?ref=${currentUser.uid}`;
    }
    return base;
  })();

  const shareText = `Check out "${product.title}" for ₦${Number(product.price || 0).toLocaleString('en-NG')} on Bold.ng`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      alert('Link: ' + shareUrl);
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: product.title,
          text: shareText,
          url: shareUrl
        });
      } catch (err) {
        if (err.name !== 'AbortError') handleCopyLink();
      }
    } else {
      handleCopyLink();
    }
  };

  const handleShareWhatsApp = () => {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(`${shareText}: ${shareUrl}`)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleShareFacebook = () => {
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleShareX = () => {
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleShareTelegram = () => {
    window.open(
      `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const s = product.specifications || {};
  const specs = [
    { label: 'Brand / Make', value: s.brand || product.brand },
    { label: 'Model / Edition', value: s.model || product.model },
    { label: 'RAM Capacity', value: s.ram || product.ram },
    { label: 'Storage / ROM', value: s.storage || product.storage },
    { label: 'Battery', value: s.battery || product.battery },
    { label: 'Color', value: s.color || product.color },
    { label: 'Processor / Chipset', value: s.processor || product.processor },
    { label: 'Screen / Dimensions', value: s.screenSize || product.screenSize || product.dimensions },
    { label: 'Warranty & Accessories', value: s.warranty || product.warranty }
  ].filter((spec) => spec.value && String(spec.value).trim() !== '');

  const conditionLabel =
    {
      brand_new: 'Brand New',
      uk_used: 'UK Used',
      nigerian_used: 'Nigerian Used',
      refurbished: 'Refurbished'
    }[product.condition] || product.condition;

  return (
    <div className="min-h-screen bg-slate-100 pb-16">
      {/* Top Breadcrumb Bar */}
      <div className="bg-[#0B132B] text-white border-b-2 border-[#FF5A00]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('/marketplace')}
            className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-200 hover:text-[#FF5A00] cursor-pointer transition-colors"
          >
            <ArrowLeft size={16} /> Back to Marketplace
          </button>

          <span className="text-xs font-bold text-slate-300 truncate">
            {product.category || 'General'}
            {product.subCategory ? ` • ${product.subCategory}` : ''}
          </span>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: LARGE MEDIA STAGE */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
            <div className="relative w-full min-h-[340px] sm:min-h-[480px] bg-slate-50 flex items-center justify-center p-4 sm:p-6">
              {hasMedia ? (
                isVideo ? (
                  <video
                    src={mediaUrl}
                    controls
                    className="w-full max-h-[520px] rounded-2xl object-contain bg-black"
                  />
                ) : (
                  <img
                    src={mediaUrl}
                    alt={product.title}
                    className="w-full max-h-[520px] object-contain rounded-2xl"
                  />
                )
              ) : (
                <Package size={72} className="text-slate-300" />
              )}

              <span
                className={`absolute top-4 left-4 inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wide px-3.5 py-1.5 rounded-full shadow-sm ${
                  isSolo ? 'bg-blue-600 text-white' : 'bg-[#0B132B] text-white'
                }`}
              >
                {isSolo ? (
                  <>
                    <UserCheck size={14} /> {product.sellerName || 'Bold.ng Seller'}
                  </>
                ) : (
                  <>
                    <ShieldCheck size={14} className="text-[#FF5A00]" /> {product.sellerName || 'Bold.ng Store'}
                  </>
                )}
              </span>

              {conditionLabel && (
                <span className="absolute top-4 right-4 text-xs font-bold px-3.5 py-1.5 rounded-full bg-white text-[#0B132B] border border-slate-200 shadow-sm">
                  {conditionLabel}
                </span>
              )}
            </div>

            {/* Universal Share Bar */}
            <div className="px-6 py-4 bg-white border-t border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-500">Share this listing</span>
                {Number(product.affiliateCommission || 0) > 0 && currentUser && (
                  <span className="text-xs font-black text-[#FF5A00]">
                    Earn {product.affiliateCommission}% affiliate commission
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FF5A00] hover:bg-[#e05000] text-white text-xs font-black cursor-pointer transition-colors"
                >
                  <Share2 size={14} /> Share Anywhere
                </button>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0B132B] text-xs font-bold cursor-pointer transition-colors"
                >
                  {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                  {copied ? 'Link Copied' : 'Copy Link'}
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={handleShareWhatsApp}
                  className="py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer transition-colors"
                >
                  WhatsApp
                </button>
                <button
                  type="button"
                  onClick={handleShareFacebook}
                  className="py-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold cursor-pointer transition-colors"
                >
                  Facebook
                </button>
                <button
                  type="button"
                  onClick={handleShareX}
                  className="py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  X
                </button>
                <button
                  type="button"
                  onClick={handleShareTelegram}
                  className="py-2 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold cursor-pointer transition-colors"
                >
                  Telegram
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: PRICE, ACTIONS & SELLER INFO */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
              <div className="flex items-center justify-between gap-2 text-xs font-bold">
                <span className="inline-flex items-center gap-1 uppercase tracking-wider text-[#FF5A00]">
                  <Tag size={13} /> {product.category || 'Marketplace'}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <MapPin size={14} className="text-[#FF5A00]" /> {displayLocation}
                </span>
              </div>

            {mediaItems.length > 1 && (
              <div className="px-4 sm:px-6 py-3 bg-white border-t border-slate-100 flex items-center gap-2.5 overflow-x-auto">
                {mediaItems.map((item, idx) => (
                  <button
                    key={`${item.url}-${idx}`}
                    type="button"
                    onClick={() => setActiveMediaIndex(idx)}
                    className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                      idx === safeIndex
                        ? 'border-[#FF5A00] ring-2 ring-[#FF5A00]/30 scale-105'
                        : 'border-slate-200 opacity-75 hover:opacity-100'
                    }`}
                  >
                    {item.type === 'video' ? (
                      <div className="w-full h-full bg-[#0B132B] text-white flex flex-col items-center justify-center text-[10px] font-black">
                        <span>▶ VIDEO</span>
                      </div>
                    ) : (
                      <img
                        src={item.url}
                        alt={`Thumbnail ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </button>
                ))}
              </div>
            )}

              <h1 className="text-2xl sm:text-3xl font-black text-[#0B132B] leading-tight">
                {product.title}
              </h1>

              <div className="pt-2 border-t border-slate-100 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Price
                  </p>
                  <p className="text-3xl sm:text-4xl font-black text-[#0B132B] tracking-tight mt-1">
                    ₦{Number(product.price || 0).toLocaleString('en-NG')}
                  </p>
                </div>

                {!isSolo && (
                  <div className="flex items-center gap-2 bg-slate-100 rounded-xl p-1">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-8 h-8 rounded-lg bg-white text-[#0B132B] flex items-center justify-center shadow-sm hover:bg-slate-50 cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="w-8 text-center text-sm font-black text-[#0B132B]">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      className="w-8 h-8 rounded-lg bg-white text-[#0B132B] flex items-center justify-center shadow-sm hover:bg-slate-50 cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-2 space-y-3">
                {isSolo ? (
                  <>
                    {whatsappLink && (
                      <a
                        href={whatsappLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors shadow-md"
                      >
                        <MessageSquare size={17} /> Contact Seller on WhatsApp
                      </a>
                    )}
                    {rawPhone && (
                      <a
                        href={`tel:${rawPhone}`}
                        className="w-full bg-[#0B132B] hover:bg-slate-800 text-white font-black py-4 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
                      >
                        <Phone size={17} className="text-[#FF5A00]" /> Call Seller Directly
                      </a>
                    )}
                    {sellerId && (
                      <button
                        type="button"
                        onClick={() => navigate(currentUser ? `/chat/${sellerId}` : '/signup')}
                        className="w-full bg-slate-100 hover:bg-slate-200 text-[#0B132B] font-black py-3.5 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        <MessageSquare size={16} /> Message on Bold.ng
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onTriggerCheckout && onTriggerCheckout({ ...product, quantity })
                      }
                      className="w-full bg-[#FF5A00] hover:bg-[#e05000] text-white font-black py-4 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-lg shadow-orange-500/25"
                    >
                      <ShieldCheck size={18} /> Buy Safely via Escrow
                    </button>

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => onAddToCart && onAddToCart({ ...product, quantity })}
                        className="bg-slate-100 hover:bg-slate-200 text-[#0B132B] font-black py-3.5 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        <ShoppingCart size={16} /> Add to Basket
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          navigate(currentUser && sellerId ? `/chat/${sellerId}` : '/signup')
                        }
                        className="bg-[#0B132B] hover:bg-slate-800 text-white font-black py-3.5 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        <MessageSquare size={16} className="text-[#FF5A00]" /> Chat Seller
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* Seller Info Card */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#0B132B] text-white flex items-center justify-center shrink-0">
                    {isSolo ? <UserCheck size={18} /> : <Store size={18} className="text-[#FF5A00]" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-black text-[#0B132B] truncate">{sellerName}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {product.sellerName || 'Bold.ng Seller'}
                    </p>
                  </div>
                </div>
                {product.shopOrMeetup && (
                  <p className="text-xs text-slate-600 pt-1 border-t border-slate-200/80">
                    <strong className="text-[#0B132B]">Shop / Meetup:</strong> {product.shopOrMeetup}
                  </p>
                )}
              </div>

              {/* Trust Guarantee Box */}
              <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4 flex items-start gap-3">
                <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                <p className="text-xs text-slate-700 leading-relaxed">
                  {isSolo ? (
                    <>
                      <strong className="text-[#0B132B]">Direct P2P Safety Tip:</strong> Always inspect items in a safe public place before paying solo sellers.
                    </>
                  ) : (
                    <>
                      <strong className="text-[#0B132B]">Bold.ng Escrow Protection:</strong> Your payment is held securely in our Escrow Vault and only released after you confirm delivery.
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* SPECIFICATIONS & DESCRIPTION SECTION */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8">
          {specs.length > 0 && (
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
              <h2 className="text-lg font-black text-[#0B132B] mb-5">
                Key Specifications
              </h2>
              <dl className="divide-y divide-slate-100">
                {specs.map((spec) => (
                  <div
                    key={spec.label}
                    className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 text-sm"
                  >
                    <dt className="font-bold text-slate-500">{spec.label}</dt>
                    <dd className="font-extrabold text-[#0B132B] sm:text-right">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          <div
            className={`${
              specs.length > 0 ? 'lg:col-span-6' : 'lg:col-span-12'
            } bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm`}
          >
            <h2 className="text-lg font-black text-[#0B132B] mb-4">
              Product Description &amp; Notes
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {product.description || 'No additional description provided by the seller.'}
            </p>
          </div>
        </div>

        {/* RELATED LISTINGS */}
        {relatedItems.length > 0 && (
          <div className="mt-12 space-y-5">
            <h2 className="text-xl font-black text-[#0B132B]">
              More in {product.category}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedItems.map((rel) => {
                const relId = rel.id || rel.docId;
                return (
                  <div
                    key={relId}
                    onClick={() => navigate(`/product/${relId}`)}
                    className="bg-white border border-slate-200 hover:border-[#FF5A00]/50 rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all cursor-pointer flex flex-col"
                  >
                    <div className="h-48 bg-slate-50 flex items-center justify-center p-3">
                      {rel.img?.startsWith('http') ? (
                        <img
                          src={rel.img}
                          alt={rel.title}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <Package size={40} className="text-slate-300" />
                      )}
                    </div>
                    <div className="p-4 space-y-1">
                      <h3 className="text-sm font-extrabold text-[#0B132B] line-clamp-1">
                        {rel.title}
                      </h3>
                      <p className="text-lg font-black text-[#FF5A00]">
                        ₦{Number(rel.price || 0).toLocaleString('en-NG')}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
