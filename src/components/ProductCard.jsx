import React from "react";
import { Link } from "react-router-dom";

export default function ProductCard({ product }) {
  const {
    id,
    name,
    title,
    price,
    image,
    images,
    condition,
    brand,
    ram,
    storage,
    location,
    sellerType, // e.g., "merchant" | "solo"
    isVerified,
  } = product;

  const displayTitle = title || name || "Untitled Product";
  const displayImage = image || (Array.isArray(images) && images[0]) || "/bold-hq.jpg";
  const formattedPrice = Number(price || 0).toLocaleString("en-NG");
  const isMerchant = sellerType === "merchant" || isVerified;

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#FF6B00]/40 hover:shadow-xl">
      {/* Large, Bright Product Image Stage */}
      <Link
        to={`/product/${id}`}
        className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100"
      >
        <img
          src={displayImage}
          alt={displayTitle}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Top-Left Trust Badge */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {isMerchant ? (
            <span className="rounded-full bg-[#0B132B]/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white backdrop-blur-sm">
              Escrow Protected
            </span>
          ) : (
            <span className="rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-[#0B132B] shadow-sm">
              {product.sellerName || 'Bold.ng Store'}
            </span>
          )}
        </div>

        {/* Top-Right Condition Pill */}
        {condition && (
          <span className="absolute right-3 top-3 rounded-full bg-[#FF6B00] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
            {condition}
          </span>
        )}
      </Link>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          {/* Brand & Location */}
          <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-500">
            <span className="truncate uppercase tracking-wider text-[#FF6B00]">
              {brand || "Bold.ng Featured"}
            </span>
            {location && <span className="truncate">{location}</span>}
          </div>

          {/* Product Title */}
          <Link to={`/product/${id}`}>
            <h3 className="line-clamp-2 min-h-[3rem] text-base font-bold leading-snug text-[#0B132B] transition-colors group-hover:text-[#FF6B00]">
              {displayTitle}
            </h3>
          </Link>

          {/* Quick-Scan Spec Pills */}
          {(ram || storage) && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {ram && (
                <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                  {ram} RAM
                </span>
              )}
              {storage && (
                <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                  {storage}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Price + High-Visibility CTA */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Price
              </p>
              <p className="text-xl font-extrabold tracking-tight text-[#0B132B]">
                ₦{formattedPrice}
              </p>
            </div>

            <Link
              to={`/product/${id}`}
              className="rounded-xl bg-[#FF6B00] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#e55f00]"
            >
              {isMerchant ? "Buy Safe" : "View Item"}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}