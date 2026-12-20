import React, { useEffect } from 'react';

function formatWhatsAppNumber(raw = '') {
  let digits = String(raw).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0') && digits.length === 11) {
    digits = '234' + digits.slice(1);
  } else if (digits.length === 10 && /^[789]/.test(digits)) {
    digits = '234' + digits;
  }
  return digits;
}

export default function BoldActivityBar({ product, onBuyEscrow }) {
  const id = product?.id || product?.docId || '';
  const title = product?.title || product?.name || 'Item';
  const price = Number(product?.price || 0);
  const city = product?.location || product?.city || product?.state || 'Nigeria';
  const image =
    product?.img ||
    product?.image ||
    product?.imageUrl ||
    (Array.isArray(product?.images) && product.images[0]) ||
    '';
  const description =
    product?.description ||
    `${title} available in ${city} on Bold.ng with Escrow Buyer Protection.`;

  const rawPhone =
    product?.sellerPhone ||
    product?.phone ||
    product?.whatsapp ||
    product?.contactPhone ||
    '';

  const waNumber = formatWhatsAppNumber(rawPhone);
  const productUrl = `https://www.thebold.com.ng/product/${encodeURIComponent(id)}`;
  const formattedPrice = price > 0 ? `₦${price.toLocaleString('en-NG')}` : '';

  const waMessage = `Hi, I saw your ${title}${formattedPrice ? ` (${formattedPrice})` : ''} on Bold.ng (${productUrl}). Is it still available?`;
  const waHref = waNumber
    ? `https://wa.me/${waNumber}?text=${encodeURIComponent(waMessage)}`
    : `https://wa.me/?text=${encodeURIComponent(waMessage)}`;
  const callHref = rawPhone ? `tel:${String(rawPhone).replace(/\s+/g, '')}` : '';

  useEffect(() => {
    if (!product || !title || price <= 0) return;

    const schema = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: title,
      description: String(description).slice(0, 500),
      ...(image ? { image: [image] } : {}),
      brand: {
        '@type': 'Brand',
        name: product?.brand || 'Bold.ng Marketplace',
      },
      offers: {
        '@type': 'Offer',
        url: productUrl,
        priceCurrency: 'NGN',
        price: price.toFixed(2),
        availability: 'https://schema.org/InStock',
        seller: {
          '@type': 'Organization',
          name: product?.sellerName || 'Bold.ng Verified Merchant',
        },
      },
    };

    const scriptId = 'bold-product-jsonld';
    let script = document.getElementById(scriptId);
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(schema);
    document.title = `${title}${formattedPrice ? ` - ${formattedPrice}` : ''} in ${city} | Bold.ng`;

    return () => {
      const existing = document.getElementById(scriptId);
      if (existing) existing.remove();
    };
  }, [product, id, title, price, city, image, description, productUrl, formattedPrice]);

  if (!product) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-[#0B132B] border-t-2 border-[#FF5A00] px-3 py-2.5 flex items-center justify-between gap-2 shadow-lg">
      {callHref && (
        <a
          href={callHref}
          className="flex-1 text-center py-2.5 px-2 rounded-lg bg-white text-[#0B132B] font-bold text-sm"
        >
          Call Seller
        </a>
      )}
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        className="flex-1 text-center py-2.5 px-2 rounded-lg bg-[#25D366] text-white font-bold text-sm"
      >
        WhatsApp
      </a>
      {onBuyEscrow && (
        <button
          type="button"
          onClick={onBuyEscrow}
          className="flex-1 py-2.5 px-2 rounded-lg bg-[#FF5A00] text-white font-bold text-sm cursor-pointer"
        >
          Buy Escrow
        </button>
      )}
    </div>
  );
}
