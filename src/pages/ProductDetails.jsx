import AdFlyerButton from '../components/AdFlyerButton';
import { formatConditionLabel } from '../data/subcategorySpecs';
import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, updateDoc, increment } from 'firebase/firestore';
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
  const [sellerContact, setSellerContact] = useState({ whatsapp: '', phone: '', kycStatus: '', isVerified: false, ninVerified: false, cacVerified: false, loaded: false });

  useEffect(() => {
    if (window.fbq && (product?.id || product?.docId)) {
      const productId = String(product.id || product.docId);
      window.fbq('track', 'ViewContent', {
        content_ids: [productId],
        content_type: 'product',
        content_name: product.title || product.name || '',
        value: Number(String(product.price ?? 0).replace(/[^0-9.]/g, '')) || 0,
        currency: 'NGN',
      });
    }
  }, [product?.id, product?.docId]);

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

  // Load Seller's Live Contact & NIN/CAC Verification Status
  useEffect(() => {
    const sId = product?.sellerId || product?.merchantId || product?.ownerUid;
    if (!db || !sId) return;

    let active = true;
    setSellerContact({
      whatsapp: '',
      phone: '',
      kycStatus: '',
      isVerified: false,
      ninVerified: false,
      cacVerified: false,
      loaded: false
    });

    async function loadSellerContact() {
      try {
        const userSnap = await getDoc(doc(db, 'users', sId));
        if (!active) return;
        if (userSnap.exists()) {
          const data = userSnap.data() || {};
          const profile = data.sellerProfile || {};
          const kycStatus = String(data.kycStatus || '').toLowerCase();
          const roleStr = String(data.role || '').toLowerCase();
          const ninVerified = Boolean(data.ninVerified);
          const cacVerified = Boolean(data.cacVerified);
          const isVerified =
            ninVerified ||
            cacVerified ||
            kycStatus === 'verified' ||
            kycStatus === 'approved' ||
            Boolean(data.isVerified || data.verified || roleStr === 'ceo');
          setSellerContact({
            whatsapp: profile.whatsapp || data.whatsapp || '',
            phone: profile.phone || data.phone || '',
            kycStatus,
            isVerified,
            ninVerified,
            cacVerified,
            loaded: true
          });
        } else {
          setSellerContact((prev) => ({ ...prev, loaded: true }));
        }
      } catch (err) {
        console.error('Could not fetch seller contact:', err);
        if (active) setSellerContact((prev) => ({ ...prev, loaded: true }));
      }
    }

    loadSellerContact();
    return () => {
      active = false;
    };
  }, [product]);

  // Helper: resolve viewer location (Vercel Geo) + sex & age group (logged-in profile)
  const getViewerDemographics = async () => {
    let location = 'Nigeria';
    try {
      const cachedLoc = typeof window !== 'undefined' ? window.sessionStorage.getItem('bold_viewer_loc') : null;
      if (cachedLoc) {
        location = cachedLoc;
      } else {
        const res = await fetch('/api/viewer-geo');
        if (res.ok) {
          const geo = await res.json();
          if (geo?.location) {
            location = geo.location;
            if (typeof window !== 'undefined') window.sessionStorage.setItem('bold_viewer_loc', location);
          }
        }
      }
    } catch {}

    let sex = 'Guest / Unspecified';
    let ageGroup = 'Guest / Unspecified';

    if (currentUser?.uid && db) {
      try {
        const uSnap = await getDoc(doc(db, 'users', currentUser.uid));
        if (uSnap.exists()) {
          const u = uSnap.data() || {};
          const rawSex = u.sex || u.gender || u.sellerProfile?.sex || u.sellerProfile?.gender || '';
          if (rawSex) {
            sex = String(rawSex).trim();
          }

          if (u.ageGroup) {
            ageGroup = String(u.ageGroup).trim();
          } else {
            const ageNum = Number(u.age || 0);
            if (ageNum > 0) {
              if (ageNum < 18) ageGroup = 'Under 18';
              else if (ageNum <= 24) ageGroup = '18-24';
              else if (ageNum <= 34) ageGroup = '25-34';
              else if (ageNum <= 44) ageGroup = '35-44';
              else if (ageNum <= 54) ageGroup = '45-54';
              else ageGroup = '55+';
            }
          }
        }
      } catch {}
    }

    const cleanKey = (val) => String(val || 'Unknown').replace(/[.#$/\[\]]/g, '-').trim() || 'Unknown';
    return {
      locKey: cleanKey(location),
      sexKey: cleanKey(sex),
      ageKey: cleanKey(ageGroup)
    };
  };

  // Track real-time Ad Views + Demographics (once per session, excluding seller self-views)
  useEffect(() => {
    const prodId = product?.id || product?.docId;
    if (!db || !prodId || product?.adStatus !== 'active') return;
    if (product?.adExpiresAt && new Date(product.adExpiresAt).getTime() <= Date.now()) return;

    const ownerId = product?.sellerId || product?.merchantId || product?.ownerUid;
    if (currentUser?.uid && ownerId && currentUser.uid === ownerId) return;

    const viewKey = `bold_ad_viewed_${prodId}`;
    if (typeof window !== 'undefined' && window.sessionStorage.getItem(viewKey)) return;

    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(viewKey, '1');
    }

    getViewerDemographics().then(({ locKey, sexKey, ageKey }) => {
      updateDoc(doc(db, 'products', prodId), {
        adViews: increment(1),
        [`adDemo.viewLocations.${locKey}`]: increment(1),
        [`adDemo.viewSex.${sexKey}`]: increment(1),
        [`adDemo.viewAge.${ageKey}`]: increment(1)
      }).catch(() => {});
    });
  }, [product, currentUser]);

  const trackAdContactClick = () => {
    const prodId = product?.id || product?.docId;
    if (!db || !prodId || product?.adStatus !== 'active') return;
    if (product?.adExpiresAt && new Date(product.adExpiresAt).getTime() <= Date.now()) return;

    const ownerId = product?.sellerId || product?.merchantId || product?.ownerUid;
    if (currentUser?.uid && ownerId && currentUser.uid === ownerId) return;

    getViewerDemographics().then(({ locKey, sexKey, ageKey }) => {
      updateDoc(doc(db, 'products', prodId), {
        clicks: increment(1),
        adContactClicks: increment(1),
        ...(product?.promotionSettings?.active ? { 'promotionSettings.clicks': increment(1) } : {}),
        [`adDemo.clickLocations.${locKey}`]: increment(1),
        [`adDemo.clickSex.${sexKey}`]: increment(1),
        [`adDemo.clickAge.${ageKey}`]: increment(1)
      }).catch(() => {});
    });
  };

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

  const sponsoredSimilarItems = useMemo(() => {
    if (!product || !items.length) return [];
    const currentId = product.id || product.docId;
    const now = Date.now();

    return items
      .filter((i) => {
        const itemId = i.id || i.docId;
        if (!itemId || itemId === currentId) return false;
        if (i.status === 'sold' || i.isSold) return false;
        if (i.adStatus !== 'active') return false;
        if (i.adExpiresAt) {
          const expMs = new Date(i.adExpiresAt).getTime();
          if (!Number.isNaN(expMs) && expMs <= now) return false;
        }
        return !product.category || !i.category || i.category === product.category;
      })
      .sort((a, b) => {
        const aSpon = a.adType === 'sponsored' || a.promoTier === 'premium' || a.isPremium ? 1 : 0;
        const bSpon = b.adType === 'sponsored' || b.promoTier === 'premium' || b.isPremium ? 1 : 0;
        if (bSpon !== aSpon) return bSpon - aSpon;
        const aTime = a.adApprovedAt ? new Date(a.adApprovedAt).getTime() : 0;
        const bTime = b.adApprovedAt ? new Date(b.adApprovedAt).getTime() : 0;
        return bTime - aTime;
      })
      .slice(0, 4);
  }, [items, product]);

  // Dynamic SEO: title, meta description, canonical URL, and Google Product JSON-LD
  useEffect(() => {
    if (!product) return;

    const prodId = product.id || product.docId;
    const priceNum = Number(product.price || 0);
    const formattedPrice = `₦${priceNum.toLocaleString('en-NG')}`;
    const loc = product.location || product.adTargetLocation || 'Nigeria';
    const canonicalUrl = `https://thebold.com.ng/product/${prodId}`;
    const coverImg =
      (Array.isArray(product.images) && product.images[0]) ||
      product.imageUrl ||
      (product.img?.startsWith('http') ? product.img : 'https://thebold.com.ng/bold-hq.jpg');

    const prevTitle = document.title;
    document.title = `${product.title} Ã¢â‚¬â€œ ${formattedPrice} in ${loc} | Bold.ng`;

    const descText = (
      product.description ||
      `Buy ${product.title} for ${formattedPrice} in ${loc} on Bold.ng. Verified sellers and safe marketplace shopping in Nigeria.`
    )
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 160);

    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    const prevDesc = metaDesc.getAttribute('content') || '';
    metaDesc.setAttribute('content', descText);

    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    const prevCanonical = canonicalLink.getAttribute('href') || '';
    canonicalLink.setAttribute('href', canonicalUrl);

    const conditionRaw = String(product.condition || '').toLowerCase();
    const schemaCondition = conditionRaw.includes('new')
      ? 'https://schema.org/NewCondition'
      : conditionRaw.includes('refurb')
      ? 'https://schema.org/RefurbishedCondition'
      : 'https://schema.org/UsedCondition';

    const isOutOfStock = product.status === 'sold' || product.isSold;
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.title,
      image: Array.isArray(product.images) && product.images.length > 0 ? product.images : [coverImg],
      description: descText,
      category: product.category || 'Marketplace',
      sku: prodId,
      offers: {
        '@type': 'Offer',
        url: canonicalUrl,
        priceCurrency: 'NGN',
        price: priceNum,
        itemCondition: schemaCondition,
        availability: isOutOfStock
          ? 'https://schema.org/OutOfStock'
          : 'https://schema.org/InStock',
        seller: {
          '@type': 'Organization',
          name: product.businessName || product.sellerName || 'Bold.ng Seller'
        }
      }
    };

    const scriptId = 'bold-product-jsonld';
    let ldScript = document.getElementById(scriptId);
    if (!ldScript) {
      ldScript = document.createElement('script');
      ldScript.id = scriptId;
      ldScript.type = 'application/ld+json';
      document.head.appendChild(ldScript);
    }
    ldScript.textContent = JSON.stringify(jsonLd);

    return () => {
      document.title = prevTitle || 'Bold.ng Ã¢â‚¬â€œ Buy & Sell Safely in Nigeria';
      if (metaDesc && prevDesc) metaDesc.setAttribute('content', prevDesc);
      if (canonicalLink && prevCanonical) canonicalLink.setAttribute('href', prevCanonical);
      const existingScript = document.getElementById(scriptId);
      if (existingScript) existingScript.remove();
    };
  }, [product]);

  // Capture ?ref= affiliate code (30-day attribution window)
  React.useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const refCode = params.get('ref');
      if (refCode && refCode.trim()) {
        const payload = {
          code: refCode.trim(),
          productId: product?.id || null,
          expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
        };
        localStorage.setItem('bold_affiliate_ref', JSON.stringify(payload));
      }
    } catch (_) {}
  }, [product?.id]);

  // Facebook-Style Listing Insights Tracker (Views, Clicks, Locations, Age Brackets)
  const sanitizeKey = (val) => String(val || 'Unknown').replace(/[.#$/[\]]/g, '').trim().slice(0, 40) || 'Unknown';

  const recordListingClick = React.useCallback(async () => {
    if (!product?.id || !db) return;
    try {
      await updateDoc(doc(db, 'products', product.id), {
        clicks: increment(1),
      });
    } catch (_) {}
  }, [product?.id]);

  React.useEffect(() => {
    if (!product?.id || !db) return;
    const sessionKey = `bold_viewed_${product.id}`;
    if (sessionStorage.getItem(sessionKey)) return;
    sessionStorage.setItem(sessionKey, '1');

    (async () => {
      try {
        let viewerLoc = currentUser?.state || currentUser?.location || '';
        if (!viewerLoc) {
          try {
            const res = await fetch('/api/geo');
            if (res.ok) {
              const geo = await res.json();
              viewerLoc = geo.location || 'Nigeria';
            }
          } catch (_) {
            viewerLoc = 'Nigeria';
          }
        }
        const locKey = sanitizeKey(viewerLoc || 'Nigeria');
        const ageKey = sanitizeKey(currentUser?.ageBracket || 'Guest / Unspecified');

        await updateDoc(doc(db, 'products', product.id), {
          views: increment(1),
          [`analytics.locations.${locKey}`]: increment(1),
          [`analytics.ageBrackets.${ageKey}`]: increment(1),
          lastViewedAt: new Date().toISOString(),
        });
      } catch (_) {}
    })();
  }, [product?.id, currentUser?.uid]);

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
    product.sellerName || (isSolo ? 'Bold.ng Solo Seller' : 'Bold.ng Merchant');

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
    ? `https://api.whatsapp.com/send?phone=${formattedWa}&text=${encodeURIComponent(
        `Hello, I saw your listing "${product.title}" on Bold.ng and I'm interested.`
      )}`
    : null;


  const affiliateRate = Number(product?.affiliateCommission || 0);
  const isAffiliateEligible = affiliateRate > 0;

  const handleCopyAffiliateLink = async () => {
    const refId = currentUser?.uid || currentUser?.email?.split('@')[0];
    if (!refId) {
      alert('Please sign in first to generate your personal BOLD.NG affiliate link.');
      return;
    }
    const baseUrl = window.location.origin + window.location.pathname;
    const affLink = `${baseUrl}?ref=${encodeURIComponent(refId)}`;
    try {
      await navigator.clipboard.writeText(affLink);
      alert(`Affiliate link copied! Earn ${affiliateRate}% once the buyer confirms delivery.`);
    } catch (_) {
      alert('Your Affiliate Link: ' + affLink);
    }
  };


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
    const waShareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText}: ${shareUrl}`)}`;
    if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
      window.location.href = waShareUrl;
    } else {
      window.open(waShareUrl, '_blank', 'noopener,noreferrer');
    }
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
    formatConditionLabel(product.condition);

  return (
    <div className="min-h-screen bg-white text-[#0B132B] pb-16">
      {/* Clean White Breadcrumb Bar */}
      <div className="bg-white border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('/marketplace')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#FF5A00] cursor-pointer transition-colors"
          >
            <ArrowLeft size={15} /> Back to Marketplace
          </button>

          <span className="text-xs font-medium text-slate-400 truncate">
            {product.category || 'General'}
            {product.subCategory ? ` / ${product.subCategory}` : ''}
          </span>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* LEFT: CLEAN AMAZON-STYLE MEDIA STAGE */}
          <div className="lg:col-span-7 space-y-3">
            <div className="relative w-full aspect-square sm:aspect-[4/3] bg-[#F6F6F6] rounded-2xl overflow-hidden flex items-center justify-center p-4 sm:p-6">
              {hasMedia ? (
                isVideo ? (
                  <video
                    src={mediaUrl}
                    controls
                    className="w-full h-full max-h-[500px] rounded-xl object-contain bg-black"
                  />
                ) : (
                  <img
                    src={mediaUrl}
                    alt={product.title}
                    className="w-full h-full max-h-[500px] object-contain"
                  />
                )
              ) : (
                <Package size={64} className="text-slate-300" />
              )}

              {conditionLabel && (
                <span className="absolute top-3 left-3 text-[11px] font-semibold px-2.5 py-1 rounded-md bg-white/95 text-[#0B132B] shadow-sm">
                  {conditionLabel}
                </span>
              )}
            </div>

            {/* Thumbnail Strip (Directly Below Main Photo) */}
            {mediaItems.length > 1 && (
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {mediaItems.map((item, idx) => (
                  <button
                    key={`${item.url}-${idx}`}
                    type="button"
                    onClick={() => setActiveMediaIndex(idx)}
                    className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden shrink-0 border-2 bg-[#F6F6F6] transition-all cursor-pointer ${
                      idx === safeIndex
                        ? 'border-[#FF5A00]'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    {item.type === 'video' ? (
                      <div className="w-full h-full bg-[#0B132B] text-white flex flex-col items-center justify-center text-[10px] font-bold">
                        <span>VIDEO</span>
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

            {/* Compact Single-Row Share Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">Share:</span>
                {Number(product.affiliateCommission || 0) > 0 && currentUser && (
                  <span className="text-[11px] font-bold text-[#FF5A00]">
                    Earn {product.affiliateCommission}%
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-slate-200 text-[#0B132B] text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Share2 size={13} /> Share
                </button>
                {isAffiliateEligible && (
                  <button
                    type="button"
                    onClick={handleCopyAffiliateLink}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-black transition-colors cursor-pointer"
                  >
                    Earn {affiliateRate}% &middot; Copy Affiliate Link
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-slate-200 text-[#0B132B] text-xs font-semibold cursor-pointer transition-colors"
                >
                  {copied ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={handleShareWhatsApp}
                  className="px-3 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer transition-colors"
                >
                  WhatsApp
                </button>
                <button
                  type="button"
                  onClick={handleShareFacebook}
                  className="px-3 py-1.5 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold cursor-pointer transition-colors"
                >
                  Facebook
                </button>
                <AdFlyerButton
                  product={product}
                  sellerMeta={sellerContact}
                  format="square"
                  variant="pill"
                  label="Feed Flyer"
                />
                <AdFlyerButton
                  product={product}
                  sellerMeta={sellerContact}
                  format="status"
                  variant="pill"
                  label="Status Flyer"
                />
              </div>
            </div>
          </div>

          {/* RIGHT: CLEAN PRICE, SELLER & ACTIONS */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#0B132B]">
                  {isSolo ? (
                    <>
                      <UserCheck size={14} className="text-blue-600" /> {product.sellerName || 'Bold.ng Seller'}
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={14} className="text-[#FF5A00]" /> {product.sellerName || 'Bold.ng Store'}
                    </>
                  )}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500 font-medium">
                  <MapPin size={13} className="text-slate-400" /> {displayLocation}
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-black text-[#0B132B] leading-snug">
                {product.title}
              </h1>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-4">
                <div className="flex flex-wrap items-baseline gap-2.5">
               <p className="text-3xl font-black text-[#0B132B] tracking-tight">
                 &#8358;{Number(product.price || 0).toLocaleString('en-NG')}
               </p>
               {Number(product.originalPrice || 0) > Number(product.price || 0) && (
                 <>
                   <span className="text-base font-semibold text-slate-400 line-through">
                     &#8358;{Number(product.originalPrice).toLocaleString('en-NG')}
                   </span>
                   <span className="rounded-full bg-[#FF5A00]/10 px-2.5 py-0.5 text-xs font-black text-[#FF5A00]">
                     -{Math.round(((Number(product.originalPrice) - Number(product.price)) / Number(product.originalPrice)) * 100)}% OFF
                   </span>
                 </>
               )}
             </div>

                {!isSolo && (
                  <div className="flex items-center gap-2 bg-[#F4F5F7] rounded-xl p-1">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-8 h-8 rounded-lg bg-white text-[#0B132B] flex items-center justify-center shadow-sm hover:bg-slate-50 cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="w-7 text-center text-sm font-bold text-[#0B132B]">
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
                        onClick={trackAdContactClick}
                        target={/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? undefined : '_blank'}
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
                        onClick={() => navigate(currentUser ? `/chat/${sellerId}?item=${encodeURIComponent(product.id || product.docId || id)}` : '/signup')}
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
                        { trackAdContactClick(); onTriggerCheckout && onTriggerCheckout({ ...product, quantity }); }
                      }
                      className="w-full bg-[#FF5A00] hover:bg-[#e05000] text-white font-black py-4 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-lg shadow-orange-500/25"
                    >
                      <ShieldCheck size={18} /> Buy Safely via Escrow
                    </button>

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => { trackAdContactClick(); onAddToCart && onAddToCart({ ...product, quantity }); }}
                        className="bg-slate-100 hover:bg-slate-200 text-[#0B132B] font-black py-3.5 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        <ShoppingCart size={16} /> Add to Basket
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          navigate(currentUser && sellerId ? `/chat/${sellerId}?item=${encodeURIComponent(product.id || product.docId || id)}` : '/signup')
                        }
                        className="bg-[#0B132B] hover:bg-slate-800 text-white font-black py-3.5 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        <MessageSquare size={16} className="text-[#FF5A00]" /> Chat Seller
                      </button>
                    </div>
                    {/* One-Tap Quick-Message Chips -> Private Bold.ng Chat */}
                    <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-3">
                      <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 mb-2">
                        Quick Ask Seller on Bold.ng Chat (Private)
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          'Is this still available?',
                          'What is your last price?',
                          'Can you deliver to my location?',
                          'I want to pay via Bold.ng Escrow'
                        ].map((quickMsg) => (
                          <button
                            key={quickMsg}
                            type="button"
                            onClick={() => {
                              trackAdContactClick();
                              const prodId = product.id || product.docId || id;
                              const fullMsg = `${quickMsg} (${product.title})`;
                              navigate(
                                currentUser && sellerId
                                  ? `/chat/${sellerId}?item=${encodeURIComponent(prodId)}&msg=${encodeURIComponent(fullMsg)}`
                                  : '/signup'
                              );
                            }}
                            className="px-2.5 py-1.5 rounded-full bg-white hover:bg-[#FF5A00] hover:text-white text-[#0B132B] border border-slate-200 hover:border-[#FF5A00] text-[11px] font-bold transition-colors cursor-pointer shadow-xs"
                          >
                            {quickMsg}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 3-Step BOLD-ESCROW Buyer Protection Strip */}
                    <div className="mt-3 rounded-2xl border border-[#0B132B]/10 bg-[#0B132B]/[0.03] p-3.5">
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#0B132B]">
                          <ShieldCheck size={15} className="text-[#FF5A00]" />
                          BOLD-ESCROW Buyer Protection
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          48-Hr Inspection
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div className="flex items-start gap-2 bg-white rounded-xl p-2.5 border border-slate-100">
                          <span className="w-5 h-5 rounded-full bg-[#FF5A00] text-white text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">1</span>
                          <div>
                            <p className="text-[11px] font-black text-[#0B132B] leading-tight">Pay into Escrow</p>
                            <p className="text-[10px] text-slate-500 leading-snug mt-0.5">Bold.ng holds your money safely—never sent straight to the seller.</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-2 bg-white rounded-xl p-2.5 border border-slate-100">
                          <span className="w-5 h-5 rounded-full bg-[#0B132B] text-white text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">2</span>
                          <div>
                            <p className="text-[11px] font-black text-[#0B132B] leading-tight">Receive &amp; Inspect</p>
                            <p className="text-[10px] text-slate-500 leading-snug mt-0.5">Check your item within 48 hours to confirm it matches the listing.</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-2 bg-white rounded-xl p-2.5 border border-slate-100">
                          <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">3</span>
                          <div>
                            <p className="text-[11px] font-black text-[#0B132B] leading-tight">Confirm &amp; Release</p>
                            <p className="text-[10px] text-slate-500 leading-snug mt-0.5">Seller gets paid only after you approve—or get a full refund.</p>
                          </div>
                        </div>
                      </div>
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
                    {(() => {
                      const hasLoaded = Boolean(sellerContact.loaded);
                      const isNin = hasLoaded ? Boolean(sellerContact.ninVerified) : Boolean(product.ninVerified);
                      const isCac = hasLoaded ? Boolean(sellerContact.cacVerified) : Boolean(product.cacVerified);
                      const isVer = hasLoaded
                        ? Boolean(sellerContact.isVerified || isNin || isCac)
                        : Boolean(product.isVerified || isNin || isCac);
                      const badgeText = isNin && isCac
                        ? 'NIN + CAC Verified'
                        : isCac
                        ? 'CAC Verified'
                        : isNin
                        ? 'NIN Verified'
                        : isVer
                        ? 'Verified Seller'
                        : '';
                      const badgeClass = isCac && !isNin
                        ? 'bg-sky-50 text-sky-700 border-sky-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200';
                      const iconClass = isCac && !isNin ? 'text-sky-600' : 'text-emerald-600';
                      const subText = isNin && isCac
                        ? 'Identity (NIN) & Business (CAC) Verified on Bold.ng'
                        : isCac
                        ? 'CAC Registered Business Verified on Bold.ng'
                        : isNin
                        ? 'Identity (NIN) Verified on Bold.ng'
                        : isVer
                        ? 'Identity / Business Verified on Bold.ng'
                        : (product.sellerName || 'Bold.ng Seller');

                      return (
                        <>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-sm font-black text-[#0B132B] truncate">{sellerName}</p>
                            {badgeText ? (
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wider shrink-0 ${badgeClass}`}>
                                <CheckCircle2 size={11} className={iconClass} /> {badgeText}
                              </span>
                            ) : !isSolo ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold shrink-0">
                                Unverified Store
                              </span>
                            ) : null}
                          </div>
                          <p className="text-xs text-slate-500 truncate">{subText}</p>
                        </>
                      );
                    })()}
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

        {/* SPONSORED SIMILAR ITEMS */}
        {sponsoredSimilarItems.length > 0 && (
          <div className="mt-12 bg-white border border-[#FF5A00]/25 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-black text-[#0B132B]">
                    Sponsored Similar Items
                  </h2>
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#FF5A00]/10 text-[#FF5A00] border border-[#FF5A00]/25">
                    Featured
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Promoted listings in {product.category || 'this category'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {sponsoredSimilarItems.map((ad) => {
                const adId = ad.id || ad.docId;
                const isSponsoredTier =
                  ad.adType === 'sponsored' || ad.promoTier === 'premium' || ad.isPremium;
                const coverImg =
                  (Array.isArray(ad.images) && ad.images[0]) ||
                  ad.imageUrl ||
                  (ad.img?.startsWith('http') ? ad.img : '') ||
                  '';

                return (
                  <div
                    key={adId}
                    onClick={() => {
                      navigate(`/product/${adId}`);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="group bg-slate-50 hover:bg-white border border-slate-200 hover:border-[#FF5A00]/60 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col"
                  >
                    <div className="relative h-40 bg-slate-100 flex items-center justify-center overflow-hidden">
                      {coverImg ? (
                        <img
                          src={coverImg}
                          alt={ad.title}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <Package size={36} className="text-slate-300" />
                      )}
                      <span
                        className={`absolute top-2 left-2 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-sm ${
                          isSponsoredTier
                            ? 'bg-[#FF5A00] text-white'
                            : 'bg-[#0B132B] text-white'
                        }`}
                      >
                        {isSponsoredTier ? 'Sponsored' : 'Ad'}
                      </span>
                    </div>

                    <div className="p-3 space-y-1 flex-1 flex flex-col justify-between">
                      <h3 className="text-xs sm:text-sm font-extrabold text-[#0B132B] line-clamp-2 group-hover:text-[#FF5A00] transition-colors">
                        {ad.title}
                      </h3>
                      <div>
                        <p className="text-sm sm:text-base font-black text-[#FF5A00]">
                          ₦{Number(ad.price || 0).toLocaleString('en-NG')}
                        </p>
                        {(ad.location || ad.adTargetLocation) && (
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {ad.location || ad.adTargetLocation}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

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
    
      {/* RELATED ITEMS SHOWCASE */}
      {(() => {
        const pool = Array.isArray(items) ? items : [];
        const sameCat = pool.filter(
          (it) =>
            it &&
            it.id !== product?.id &&
            ((product?.subCategory && it.subCategory === product.subCategory) ||
              (product?.category && it.category === product.category))
        );
        const relatedList = (sameCat.length >= 2 ? sameCat : pool.filter((it) => it && it.id !== product?.id)).slice(0, 8);
        if (relatedList.length === 0) return null;

        return (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pb-12">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-lg sm:text-xl font-black text-white">Related Products &amp; Services</h3>
                <p className="text-xs text-slate-400 mt-0.5">More listings similar to {product?.title}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {relatedList.map((rel) => {
                const thumb = (Array.isArray(rel.images) && rel.images[0]) || rel.image || rel.img || '';
                return (
                  <a
                    key={rel.id}
                    href={`/product/${rel.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      window.location.href = `/product/${rel.id}`;
                    }}
                    className="group bg-[#0D152D] border border-white/[0.06] hover:border-[#FF5A00]/50 rounded-2xl overflow-hidden transition-all flex flex-col"
                  >
                    <div className="aspect-square bg-[#060B19] overflow-hidden">
                      {thumb && thumb.startsWith('http') ? (
                        <img
                          src={thumb}
                          alt={rel.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-3xl text-slate-600">
                          ðŸ“¦
                        </div>
                      )}
                    </div>
                    <div className="p-3 space-y-1 flex-1 flex flex-col justify-between">
                      <div className="text-xs font-bold text-white line-clamp-2 group-hover:text-[#FF5A00] transition-colors">
                        {rel.title}
                      </div>
                      <div className="pt-1 flex items-center justify-between gap-2">
                        <span className="text-sm font-black text-[#FF5A00]">
                          ₦{Number(rel.price || 0).toLocaleString('en-NG')}
                        </span>
                        {rel.location && (
                          <span className="text-[10px] text-slate-400 truncate max-w-[80px]">{rel.location}</span>
                        )}
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

