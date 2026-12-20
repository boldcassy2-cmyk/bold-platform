function toEpochMs(value) {
  if (!value) return 0;
  if (typeof value === 'number') return value;
  if (typeof value?.toMillis === 'function') return value.toMillis();
  if (typeof value?.seconds === 'number') return value.seconds * 1000;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function getBoostWeight(product) {
  if (!product) return 0;
  if (Number(product.boostWeight || 0) > 0) return Number(product.boostWeight);
  if (product.adType === 'sponsored' || product.promoTier === 'premium' || product.isPremium) return 20;
  if (product.adStatus === 'active' || product.isPromoted || product.promotionSettings?.active) return 10;
  return 0;
}

export function isActivelySponsored(product, nowMs = Date.now()) {
  if (!product) return false;

  const hasActiveFlag =
    product.adStatus === 'active' ||
    Boolean(product.isSponsored) ||
    Boolean(product.promotionSettings?.active);

  if (!hasActiveFlag) return false;

  const rawExpiry =
    product.boostExpiresAt ||
    product.adExpiresAt ||
    product.promotionSettings?.expiresAt;

  if (rawExpiry) {
    const expMs = toEpochMs(rawExpiry);
    if (expMs > 0 && expMs <= nowMs) return false;
  }

  return getBoostWeight(product) > 0;
}

export function sortSponsoredProducts(products = []) {
  const nowMs = Date.now();

  return [...products].sort((a, b) => {
    const aWeight = isActivelySponsored(a, nowMs) ? getBoostWeight(a) : 0;
    const bWeight = isActivelySponsored(b, nowMs) ? getBoostWeight(b) : 0;

    if (bWeight !== aWeight) return bWeight - aWeight;

    const aTime = toEpochMs(a.createdAt || a.updatedAt);
    const bTime = toEpochMs(b.createdAt || b.updatedAt);
    return bTime - aTime;
  });
}
