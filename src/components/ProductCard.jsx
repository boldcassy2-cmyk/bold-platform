import { isActivelySponsored } from "../utils/sortSponsoredProducts";
import { formatConditionLabel } from "../data/subcategorySpecs";
import React from "react";
import { Link } from "react-router-dom";

export default function ProductCard({ product }) {
  const {
    id,
    name,
    title,
    price,
    originalPrice,
    image,
    images,
    condition,
    brand,
    ram,
    storage,
    location,
    sellerType,
    isVerified,
    ninVerified,
    cacVerified,
  } = product;

  const displayTitle = title || name || "Untitled Product";
  const displayImage = image || (Array.isArray(images) && images[0]) || "/bold-hq.jpg";
  const currentPrice = Number(price || 0);
  const oldPrice = Number(originalPrice || 0);
  const hasDiscount = oldPrice > currentPrice && currentPrice > 0;
  const discountPct = hasDiscount ? Math.round(((oldPrice - currentPrice) / oldPrice) * 100) : 0;

  const formattedPrice = currentPrice.toLocaleString("en-NG");
  const formattedOldPrice = oldPrice.toLocaleString("en-NG");
  const isMerchant = sellerType === "merchant" || isVerified || ninVerified || cacVerified;
  const fullVerifiedLabel =
    ninVerified && cacVerified
      ? "NIN + CAC"
      : cacVerified
      ? "CAC Verified"
      : ninVerified
      ? "NIN Verified"
      : isVerified
      ? "Verified"
      : "";
  const conditionLabel = formatConditionLabel(condition);

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#FF5A00]/40 hover:shadow-lg">
      {/* Product Image Stage */}
      <Link
        to={`/product/${id}`}
        className="relative aspect-square sm:aspect-[4/3] w-full overflow-hidden bg-slate-100"
      >
        <img
          src={displayImage}
          alt={displayTitle}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Top-Left Trust / Sponsored Badges */}
        <div className="absolute left-1.5 top-1.5 sm:left-2.5 sm:top-2.5 flex flex-wrap gap-1">
          {isActivelySponsored(product) && (
            <span className="rounded-md sm:rounded-full bg-[#FF5A00] px-1.5 py-0.5 sm:px-2.5 sm:py-1 text-[9px] sm:text-[10px] font-black uppercase tracking-wide text-white shadow-sm">
              Ad
            </span>
          )}
          {isMerchant ? (
            <span className="rounded-md sm:rounded-full bg-[#0B132B]/90 px-1.5 py-0.5 sm:px-2.5 sm:py-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-sm">
              Escrow
            </span>
          ) : (
            <span className="hidden sm:inline-block rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#0B132B] shadow-sm">
              {product.sellerName || "Direct"}
            </span>
          )}
          {fullVerifiedLabel && (
            <span className="rounded-md sm:rounded-full bg-emerald-600/95 px-1.5 py-0.5 sm:px-2.5 sm:py-1 text-[9px] sm:text-[10px] font-black uppercase tracking-wide text-white shadow-sm backdrop-blur-sm">
              <span className="sm:hidden">Verified</span>
              <span className="hidden sm:inline">{fullVerifiedLabel}</span>
            </span>
          )}
        </div>

        {/* Top-Right Discount or Condition Pill */}
        {hasDiscount ? (
          <span className="absolute right-1.5 top-1.5 sm:right-2.5 sm:top-2.5 rounded-md sm:rounded-full bg-[#FF5A00] px-1.5 py-0.5 sm:px-2.5 sm:py-1 text-[9px] sm:text-[11px] font-black text-white shadow-sm">
            -{discountPct}%
          </span>
        ) : (
          conditionLabel && (
            <span className="hidden sm:inline-block absolute right-2.5 top-2.5 rounded-full bg-[#0B132B]/80 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-sm">
              {conditionLabel}
            </span>
          )
        )}
      </Link>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-2 sm:p-4">
        <div>
          {/* Brand & Location (compact on mobile) */}
          <div className="mb-0.5 sm:mb-1.5 flex items-center justify-between gap-1 text-[10px] sm:text-xs font-medium text-slate-500">
            <span className="truncate uppercase tracking-wider text-[#FF5A00] font-semibold">
              {brand || conditionLabel || "Bold.ng"}
            </span>
            {location && <span className="hidden sm:inline truncate">{location}</span>}
          </div>

          {/* Product Title */}
          <Link to={`/product/${id}`}>
            <h3 className="line-clamp-2 min-h-[2rem] sm:min-h-[2.75rem] text-xs sm:text-sm font-bold leading-snug text-[#0B132B] transition-colors group-hover:text-[#FF5A00]">
              {displayTitle}
            </h3>
          </Link>

          {/* Quick-Scan Spec Pills (hidden on tiny 3-col mobile for clean look) */}
          {(ram || storage) && (
            <div className="mt-2 hidden sm:flex flex-wrap gap-1">
              {ram && (
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                  {ram}
                </span>
              )}
              {storage && (
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                  {storage}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Price + Strikethrough Old Price + CTA */}
        <div className="mt-2 sm:mt-4 border-t border-slate-100 pt-2 sm:pt-3">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5">
            <div className="min-w-0">
              <p className="truncate text-sm sm:text-lg font-extrabold tracking-tight text-[#0B132B]">
                &#8358;{formattedPrice}
              </p>
              {hasDiscount && (
                <p className="truncate text-[10px] sm:text-xs font-medium text-slate-400 line-through">
                  &#8358;{formattedOldPrice}
                </p>
              )}
            </div>

            <Link
              to={`/product/${id}`}
              className="hidden sm:inline-block shrink-0 rounded-xl bg-[#FF5A00] px-3 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#e55200]"
            >
              {isMerchant ? "Buy Safe" : "View"}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
