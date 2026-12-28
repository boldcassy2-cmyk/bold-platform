import React, { useState } from 'react';
import { Download, Loader2, Check, AlertCircle } from 'lucide-react';

const NAIRA = '\u20A6';
const BULLET = '\u2022';
const CHECK = '\u2713';

function drawRoundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverImage(ctx, img, x, y, w, h) {
  if (!img || !img.width || !img.height) return;
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function wrapTextLines(ctx, text, maxWidth, maxLines) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines = [];
  let current = '';

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) {
        const rest = [current, ...words.slice(i + 1)].join(' ');
        let trimmed = rest;
        while (trimmed.length > 0 && ctx.measureText(`${trimmed}...`).width > maxWidth) {
          trimmed = trimmed.slice(0, -1).trimEnd();
        }
        lines.push(ctx.measureText(rest).width <= maxWidth ? rest : `${trimmed}...`);
        return lines;
      }
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function fitFontSize(ctx, text, maxWidth, startSize, minSize, weight = '800') {
  let size = startSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px "Segoe UI", Arial, sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) return size;
    size -= 2;
  }
  return minSize;
}

function formatConditionText(raw) {
  const val = String(raw || '').trim().toLowerCase();
  if (!val) return '';
  const map = {
    brand_new: 'BRAND NEW',
    new: 'BRAND NEW',
    uk_used: 'UK USED',
    foreign_used: 'FOREIGN USED',
    nigerian_used: 'NIGERIAN USED',
    used: 'USED',
    refurbished: 'REFURBISHED',
    open_box: 'OPEN BOX'
  };
  return map[val] || val.replace(/[_-]+/g, ' ').toUpperCase();
}

function isValidImageUrl(val) {
  return typeof val === 'string' && /^(https?:\/\/|\/|data:image\/|blob:)/i.test(val.trim());
}

function getProductImageUrl(product) {
  if (!product) return '';
  if (isValidImageUrl(product.image)) return product.image.trim();
  if (isValidImageUrl(product.img)) return product.img.trim();
  if (Array.isArray(product.images) && product.images.length > 0) {
    const first = product.images[0];
    if (isValidImageUrl(first)) return first.trim();
    if (first && isValidImageUrl(first.url)) return first.url.trim();
  }
  if (isValidImageUrl(product.thumbnail)) return product.thumbnail.trim();
  return '';
}

function createSlug(text) {
  return String(text || 'bold-deal')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'bold-deal';
}

function loadImageElement(src, useAnonymousCors = false) {
  return new Promise((resolve) => {
    const img = new Image();
    if (useAnonymousCors) img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 9000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

async function loadImageSafe(src) {
  if (!src) return { img: null, cleanup: () => {} };

  if (src.startsWith('/') || src.startsWith('data:') || src.startsWith('blob:')) {
    const localImg = await loadImageElement(src, false);
    return { img: localImg, cleanup: () => {} };
  }

  try {
    const resp = await fetch(src, { mode: 'cors', cache: 'no-store' });
    if (resp.ok) {
      const blob = await resp.blob();
      const objUrl = URL.createObjectURL(blob);
      const blobImg = await loadImageElement(objUrl, false);
      if (blobImg) {
        return {
          img: blobImg,
          cleanup: () => URL.revokeObjectURL(objUrl)
        };
      }
      URL.revokeObjectURL(objUrl);
    }
  } catch {
    // Fall through to direct CORS image load
  }

  const corsImg = await loadImageElement(src, true);
  return { img: corsImg, cleanup: () => {} };
}

function drawPill(ctx, text, x, y, opts = {}) {
  const {
    font = '800 20px "Segoe UI", Arial, sans-serif',
    bg = '#FF5A00',
    color = '#FFFFFF',
    border = null,
    padX = 20,
    height = 42,
    alignRight = false
  } = opts;

  ctx.save();
  ctx.font = font;
  const textW = ctx.measureText(text).width;
  const pillW = Math.ceil(textW + padX * 2);
  const drawX = alignRight ? x - pillW : x;

  drawRoundRect(ctx, drawX, y, pillW, height, height / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, drawX + padX, y + height / 2 + 1);
  ctx.restore();
  return pillW;
}

function drawBrandMark(ctx, logoImg, x, y, size) {
  ctx.save();
  drawRoundRect(ctx, x, y, size, size, Math.round(size * 0.24));
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  if (logoImg) {
    ctx.save();
    drawRoundRect(ctx, x + 4, y + 4, size - 8, size - 8, Math.round(size * 0.18));
    ctx.clip();
    drawCoverImage(ctx, logoImg, x + 4, y + 4, size - 8, size - 8);
    ctx.restore();
  } else {
    drawRoundRect(ctx, x, y, size, size, Math.round(size * 0.24));
    ctx.fillStyle = '#FF5A00';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${Math.round(size * 0.62)}px "Segoe UI", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('B', x + size / 2, y + size / 2 + 2);
  }
  ctx.restore();
}

function resolveTrustBadge(product, sellerMeta) {
  const isNin = Boolean(sellerMeta?.loaded ? sellerMeta.ninVerified : (sellerMeta?.ninVerified || product?.ninVerified));
  const isCac = Boolean(sellerMeta?.loaded ? sellerMeta.cacVerified : (sellerMeta?.cacVerified || product?.cacVerified));
  const isVer = Boolean(sellerMeta?.loaded ? sellerMeta.isVerified : (sellerMeta?.isVerified || product?.isVerified));

  if (isNin && isCac) {
    return { text: `${CHECK} NIN + CAC VERIFIED`, bg: 'rgba(16, 185, 129, 0.2)', border: '#10B981', color: '#6EE7B7' };
  }
  if (isCac) {
    return { text: `${CHECK} CAC VERIFIED`, bg: 'rgba(14, 165, 233, 0.2)', border: '#0EA5E9', color: '#7DD3FC' };
  }
  if (isNin) {
    return { text: `${CHECK} NIN VERIFIED`, bg: 'rgba(16, 185, 129, 0.2)', border: '#10B981', color: '#6EE7B7' };
  }
  if (isVer) {
    return { text: `${CHECK} VERIFIED SELLER`, bg: 'rgba(16, 185, 129, 0.2)', border: '#10B981', color: '#6EE7B7' };
  }
  return { text: 'BOLD-ESCROW SAFE', bg: 'rgba(255, 90, 0, 0.2)', border: '#FF5A00', color: '#FDBA74' };
}

async function renderFlyerCanvas(product, sellerMeta, format) {
  const isStatus = format === 'status';
  const width = 1080;
  const height = isStatus ? 1920 : 1080;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const title = product?.title || product?.name || 'Featured Bold.ng Listing';
  const productId = product?.id || product?.docId || '';
  const currentPrice = Number(product?.price || 0);
  const oldPrice = Number(product?.originalPrice || 0);
  const hasDiscount = oldPrice > currentPrice && currentPrice > 0;
  const discountPct = hasDiscount ? Math.round(((oldPrice - currentPrice) / oldPrice) * 100) : 0;
  const priceText = currentPrice > 0 ? `${NAIRA}${currentPrice.toLocaleString('en-NG')}` : 'Check Live Price';
  const oldPriceText = hasDiscount ? `${NAIRA}${oldPrice.toLocaleString('en-NG')}` : '';
  const conditionText = formatConditionText(product?.condition);
  const locationText = String(product?.area || product?.location || '').trim();
  const shortLink = productId ? `thebold.com.ng/product/${productId}` : 'www.thebold.com.ng';
  const trustBadge = resolveTrustBadge(product, sellerMeta);

  const specChips = [];
  if (product?.brand) specChips.push(String(product.brand).trim());
  if (product?.ram) specChips.push(String(product.ram).trim());
  if (product?.storage) specChips.push(String(product.storage).trim());

  const [logoRes, prodRes] = await Promise.all([
    loadImageSafe('/bold-logo.png'),
    loadImageSafe(getProductImageUrl(product))
  ]);

  try {
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#060B19');
    bgGrad.addColorStop(0.55, '#0D152D');
    bgGrad.addColorStop(1, '#1A1109');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    const glow = ctx.createRadialGradient(width - 120, 120, 20, width - 120, 120, 440);
    glow.addColorStop(0, 'rgba(255, 90, 0, 0.22)');
    glow.addColorStop(1, 'rgba(255, 90, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    if (!isStatus) {
      // SQUARE 1080 x 1080 (Feed / Facebook / Instagram)
      drawBrandMark(ctx, logoRes.img, 56, 36, 62);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 32px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('BOLD.NG', 132, 38);
      ctx.fillStyle = '#FF5A00';
      ctx.font = '700 18px "Segoe UI", Arial, sans-serif';
      ctx.fillText('www.thebold.com.ng', 133, 75);

      drawPill(ctx, trustBadge.text, width - 56, 46, {
        font: '900 18px "Segoe UI", Arial, sans-serif',
        bg: trustBadge.bg,
        border: trustBadge.border,
        color: trustBadge.color,
        padX: 20,
        height: 44,
        alignRight: true
      });

      const imgX = 56;
      const imgY = 128;
      const imgW = 968;
      const imgH = 520;

      ctx.save();
      drawRoundRect(ctx, imgX, imgY, imgW, imgH, 28);
      ctx.fillStyle = '#0F172A';
      ctx.fill();
      ctx.clip();

      if (prodRes.img) {
        drawCoverImage(ctx, prodRes.img, imgX, imgY, imgW, imgH);
      } else {
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(imgX, imgY, imgW, imgH);
        ctx.fillStyle = '#94A3B8';
        ctx.font = '700 28px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('View Photo on Bold.ng', imgX + imgW / 2, imgY + imgH / 2);
      }

      const shade = ctx.createLinearGradient(0, imgY + imgH - 120, 0, imgY + imgH);
      shade.addColorStop(0, 'rgba(6, 11, 25, 0)');
      shade.addColorStop(1, 'rgba(6, 11, 25, 0.78)');
      ctx.fillStyle = shade;
      ctx.fillRect(imgX, imgY + imgH - 120, imgW, 120);
      ctx.restore();

      ctx.save();
      drawRoundRect(ctx, imgX, imgY, imgW, imgH, 28);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();

      let badgeCursorX = imgX + 22;
      if (hasDiscount && discountPct > 0) {
        badgeCursorX += drawPill(ctx, `-${discountPct}% OFF`, badgeCursorX, imgY + 22, {
          font: '900 20px "Segoe UI", Arial, sans-serif',
          bg: '#FF5A00',
          color: '#FFFFFF',
          height: 42,
          padX: 18
        }) + 12;
      }
      if (conditionText) {
        drawPill(ctx, conditionText, badgeCursorX, imgY + 22, {
          font: '800 18px "Segoe UI", Arial, sans-serif',
          bg: 'rgba(6, 11, 25, 0.86)',
          color: '#FFFFFF',
          border: 'rgba(255,255,255,0.22)',
          height: 42,
          padX: 18
        });
      }

      if (locationText) {
        drawPill(ctx, locationText.slice(0, 34), imgX + 22, imgY + imgH - 60, {
          font: '700 18px "Segoe UI", Arial, sans-serif',
          bg: 'rgba(6, 11, 25, 0.84)',
          color: '#F8FAFC',
          height: 38,
          padX: 16
        });
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 40px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const titleLines = wrapTextLines(ctx, title, 968, 2);
      titleLines.forEach((line, idx) => {
        ctx.fillText(line, 56, 678 + idx * 48);
      });

      const priceY = titleLines.length > 1 ? 788 : 746;
      const priceFontSize = fitFontSize(ctx, priceText, 640, 62, 42, '900');
      ctx.font = `900 ${priceFontSize}px "Segoe UI", Arial, sans-serif`;
      ctx.fillStyle = '#FF5A00';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(priceText, 56, priceY + 46);

      if (oldPriceText) {
        const priceW = ctx.measureText(priceText).width;
        const oldX = 56 + priceW + 22;
        if (oldX < 840) {
          ctx.font = '700 30px "Segoe UI", Arial, sans-serif';
          ctx.fillStyle = '#94A3B8';
          const oldW = ctx.measureText(oldPriceText).width;
          ctx.fillText(oldPriceText, oldX, priceY + 40);
          ctx.strokeStyle = '#94A3B8';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(oldX - 2, priceY + 30);
          ctx.lineTo(oldX + oldW + 2, priceY + 30);
          ctx.stroke();
        }
      }

      const chipsY = 876;
      const itemsToShow = specChips.length > 0
        ? specChips.slice(0, 3)
        : ['3-Step Bold-Escrow', 'Private In-App Chat', 'No DM for Price'];
      let chipX = 56;
      itemsToShow.forEach((chip) => {
        const txt = String(chip).slice(0, 26);
        if (chipX > 760) return;
        chipX += drawPill(ctx, txt, chipX, chipsY, {
          font: '700 18px "Segoe UI", Arial, sans-serif',
          bg: 'rgba(255, 255, 255, 0.08)',
          border: 'rgba(255, 255, 255, 0.14)',
          color: '#E2E8F0',
          height: 38,
          padX: 16
        }) + 12;
      });

      const ctaX = 56;
      const ctaY = 944;
      const ctaW = 968;
      const ctaH = 92;
      const ctaGrad = ctx.createLinearGradient(ctaX, ctaY, ctaX + ctaW, ctaY);
      ctaGrad.addColorStop(0, '#FF5A00');
      ctaGrad.addColorStop(1, '#EA580C');
      drawRoundRect(ctx, ctaX, ctaY, ctaW, ctaH, 22);
      ctx.fillStyle = ctaGrad;
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = '900 22px "Segoe UI", Arial, sans-serif';
      ctx.fillText('BUY SAFELY WITH BOLD-ESCROW', ctaX + 28, ctaY + 18);

      const linkSize = fitFontSize(ctx, shortLink, 640, 18, 13, '700');
      ctx.font = `700 ${linkSize}px "Segoe UI", Arial, sans-serif`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fillText(shortLink, ctaX + 28, ctaY + 51);

      drawPill(ctx, 'VIEW & CHAT', ctaX + ctaW - 24, ctaY + 21, {
        font: '900 18px "Segoe UI", Arial, sans-serif',
        bg: '#FFFFFF',
        color: '#0B132B',
        height: 50,
        padX: 26,
        alignRight: true
      });
    } else {
      // VERTICAL 1080 x 1920 (WhatsApp Status / Reels / Stories)
      drawBrandMark(ctx, logoRes.img, 64, 92, 74);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 38px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('BOLD.NG', 154, 94);
      ctx.fillStyle = '#FF5A00';
      ctx.font = '700 22px "Segoe UI", Arial, sans-serif';
      ctx.fillText('www.thebold.com.ng', 155, 138);

      drawPill(ctx, trustBadge.text, width - 64, 106, {
        font: '900 20px "Segoe UI", Arial, sans-serif',
        bg: trustBadge.bg,
        border: trustBadge.border,
        color: trustBadge.color,
        padX: 22,
        height: 48,
        alignRight: true
      });

      const hookText = hasDiscount && discountPct > 0
        ? `HOT DEAL ${BULLET} SAVE ${discountPct}% TODAY`
        : 'AVAILABLE NOW ON BOLD.NG';
      drawPill(ctx, hookText, 64, 218, {
        font: '900 24px "Segoe UI", Arial, sans-serif',
        bg: '#FF5A00',
        color: '#FFFFFF',
        padX: 28,
        height: 56
      });

      const imgX = 64;
      const imgY = 308;
      const imgW = 952;
      const imgH = 870;

      ctx.save();
      drawRoundRect(ctx, imgX, imgY, imgW, imgH, 36);
      ctx.fillStyle = '#0F172A';
      ctx.fill();
      ctx.clip();

      if (prodRes.img) {
        drawCoverImage(ctx, prodRes.img, imgX, imgY, imgW, imgH);
      } else {
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(imgX, imgY, imgW, imgH);
        ctx.fillStyle = '#94A3B8';
        ctx.font = '700 32px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('View Photo on Bold.ng', imgX + imgW / 2, imgY + imgH / 2);
      }

      const shade = ctx.createLinearGradient(0, imgY + imgH - 140, 0, imgY + imgH);
      shade.addColorStop(0, 'rgba(6, 11, 25, 0)');
      shade.addColorStop(1, 'rgba(6, 11, 25, 0.82)');
      ctx.fillStyle = shade;
      ctx.fillRect(imgX, imgY + imgH - 140, imgW, 140);
      ctx.restore();

      ctx.save();
      drawRoundRect(ctx, imgX, imgY, imgW, imgH, 36);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();

      if (conditionText) {
        drawPill(ctx, conditionText, imgX + 26, imgY + 26, {
          font: '900 22px "Segoe UI", Arial, sans-serif',
          bg: 'rgba(6, 11, 25, 0.86)',
          color: '#FFFFFF',
          border: 'rgba(255,255,255,0.22)',
          height: 48,
          padX: 22
        });
      }

      if (locationText) {
        drawPill(ctx, locationText.slice(0, 36), imgX + 26, imgY + imgH - 72, {
          font: '800 22px "Segoe UI", Arial, sans-serif',
          bg: 'rgba(6, 11, 25, 0.84)',
          color: '#F8FAFC',
          height: 46,
          padX: 20
        });
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 48px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const statusLines = wrapTextLines(ctx, title, 952, 3);
      statusLines.forEach((line, idx) => {
        ctx.fillText(line, 64, 1222 + idx * 58);
      });

      const pricePanelY = 1412;
      drawRoundRect(ctx, 64, pricePanelY, 952, 134, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 90, 0, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();

      const statusPriceSize = fitFontSize(ctx, priceText, 560, 74, 48, '900');
      ctx.font = `900 ${statusPriceSize}px "Segoe UI", Arial, sans-serif`;
      ctx.fillStyle = '#FF5A00';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(priceText, 96, pricePanelY + 67);

      if (oldPriceText) {
        ctx.font = '700 34px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#94A3B8';
        ctx.textAlign = 'right';
        const oldW = ctx.measureText(oldPriceText).width;
        ctx.fillText(oldPriceText, 984, pricePanelY + 67);
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(984 - oldW - 4, pricePanelY + 67);
        ctx.lineTo(984 + 4, pricePanelY + 67);
        ctx.stroke();
      } else {
        drawPill(ctx, 'REAL PRICE', 984, pricePanelY + 42, {
          font: '900 20px "Segoe UI", Arial, sans-serif',
          bg: 'rgba(16, 185, 129, 0.16)',
          border: '#10B981',
          color: '#6EE7B7',
          height: 50,
          padX: 22,
          alignRight: true
        });
      }

      ctx.fillStyle = '#E2E8F0';
      ctx.font = '700 24px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const trustLine = `${CHECK} Bold-Escrow Protected   ${CHECK} Private Chat   ${CHECK} No DM for Price`;
      ctx.fillText(trustLine, width / 2, 1600);

      const ctaX = 64;
      const ctaY = 1656;
      const ctaW = 952;
      const ctaH = 158;
      const ctaGrad = ctx.createLinearGradient(ctaX, ctaY, ctaX + ctaW, ctaY);
      ctaGrad.addColorStop(0, '#FF5A00');
      ctaGrad.addColorStop(1, '#EA580C');
      drawRoundRect(ctx, ctaX, ctaY, ctaW, ctaH, 32);
      ctx.fillStyle = ctaGrad;
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 32px "Segoe UI", Arial, sans-serif';
      ctx.fillText('ASK SELLER OR BUY WITH ESCROW', width / 2, ctaY + 56);

      const statusLinkSize = fitFontSize(ctx, shortLink, 860, 26, 18, '700');
      ctx.font = `700 ${statusLinkSize}px "Segoe UI", Arial, sans-serif`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.fillText(shortLink, width / 2, ctaY + 110);
    }

    return canvas;
  } finally {
    logoRes.cleanup();
    prodRes.cleanup();
  }
}

export default function AdFlyerButton({
  product,
  sellerMeta = null,
  format = 'square',
  variant = 'compact',
  label = null,
  className = ''
}) {
  const [status, setStatus] = useState('idle');

  const handleDownload = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (status === 'busy' || !product) return;

    setStatus('busy');
    try {
      const canvas = await renderFlyerCanvas(product, sellerMeta, format);
      const slug = createSlug(product.title || product.name);
      const suffix = format === 'status' ? 'status-9x16' : 'feed-1x1';
      const filename = `bold-flyer-${slug}-${suffix}.png`;

      await new Promise((resolve, reject) => {
        const triggerDataUrl = () => {
          try {
            const link = document.createElement('a');
            link.download = filename;
            link.href = canvas.toDataURL('image/png');
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            resolve();
          } catch (err) {
            reject(err);
          }
        };

        if (typeof canvas.toBlob === 'function') {
          canvas.toBlob((blob) => {
            if (!blob) {
              triggerDataUrl();
              return;
            }
            const objUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.download = filename;
            link.href = objUrl;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => URL.revokeObjectURL(objUrl), 2000);
            resolve();
          }, 'image/png');
        } else {
          triggerDataUrl();
        }
      });

      setStatus('done');
      setTimeout(() => setStatus('idle'), 2200);
    } catch (err) {
      console.error('Flyer generation failed:', err);
      setStatus('error');
      setTimeout(() => setStatus('idle'), 3000);
    }
  };

  const defaultText = format === 'status' ? 'Status Flyer' : 'Flyer PNG';
  const textLabel = status === 'busy'
    ? 'Making PNG...'
    : status === 'done'
    ? 'Saved!'
    : status === 'error'
    ? 'Retry'
    : (label || defaultText);

  const baseStyles =
    variant === 'full'
      ? 'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black bg-[#0B132B] hover:bg-[#FF5A00] text-white transition-colors cursor-pointer disabled:opacity-60'
      : variant === 'pill'
      ? 'inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-orange-50 hover:bg-[#FF5A00] text-[#FF5A00] hover:text-white border border-orange-200 text-xs font-semibold cursor-pointer transition-colors disabled:opacity-60'
      : 'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-[#FF5A00]/15 hover:bg-[#FF5A00] text-[#FF5A00] hover:text-white border border-[#FF5A00]/30 transition-colors cursor-pointer disabled:opacity-60';

  const doneStyles =
    status === 'done'
      ? ' !bg-emerald-600 !text-white !border-emerald-500'
      : status === 'error'
      ? ' !bg-rose-600 !text-white !border-rose-500'
      : '';

  const iconSize = variant === 'full' ? 15 : 13;

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={status === 'busy'}
      className={`${baseStyles}${doneStyles} ${className}`.trim()}
      title={`Download ${format === 'status' ? '9:16 WhatsApp Status' : '1:1 Feed'} PNG ad flyer`}
    >
      {status === 'busy' ? (
        <Loader2 size={iconSize} className="animate-spin" />
      ) : status === 'done' ? (
        <Check size={iconSize} />
      ) : status === 'error' ? (
        <AlertCircle size={iconSize} />
      ) : (
        <Download size={iconSize} />
      )}
      <span>{textLabel}</span>
    </button>
  );
}