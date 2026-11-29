window.PhoneTycoon = window.PhoneTycoon || {};

window.PhoneTycoon.LogoRenderer = (function () {
  const imageCache = {};

  function getCachedImage(dataUrl) {
    if (!dataUrl) return null;
    if (!imageCache[dataUrl]) {
      const img = new Image();
      img.src = dataUrl;
      imageCache[dataUrl] = img;
    }
    return imageCache[dataUrl];
  }

  function drawShapePath(ctx, x, y, size, shape) {
    const cx = x + size / 2;
    const cy = y + size / 2;
    const r = size / 2;

    ctx.beginPath();
    if (shape === 'circle') {
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
    } else if (shape === 'hex') {
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i - Math.PI / 2;
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (shape === 'shield') {
      ctx.moveTo(cx, y);
      ctx.lineTo(x + size * 0.94, y + size * 0.16);
      ctx.quadraticCurveTo(x + size * 0.94, y + size * 0.68, cx, y + size);
      ctx.quadraticCurveTo(x + size * 0.06, y + size * 0.68, x + size * 0.06, y + size * 0.16);
      ctx.closePath();
    } else {
      const cr = size * 0.24;
      ctx.moveTo(x + cr, y);
      ctx.lineTo(x + size - cr, y);
      ctx.quadraticCurveTo(x + size, y, x + size, y + cr);
      ctx.lineTo(x + size, y + size - cr);
      ctx.quadraticCurveTo(x + size, y + size, x + size - cr, y + size);
      ctx.lineTo(x + cr, y + size);
      ctx.quadraticCurveTo(x, y + size, x, y + size - cr);
      ctx.lineTo(x, y + cr);
      ctx.quadraticCurveTo(x, y, x + cr, y);
      ctx.closePath();
    }
  }

  function drawVectorIcon(ctx, cx, cy, r, iconId, color) {
    if (!iconId || iconId === 'none') return;
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (iconId === 'spark') {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4 - Math.PI / 2;
        const rad = i % 2 === 0 ? r : r * 0.36;
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    } else if (iconId === 'bolt') {
      ctx.beginPath();
      ctx.moveTo(cx + r * 0.15, cy - r * 0.95);
      ctx.lineTo(cx - r * 0.52, cy + r * 0.08);
      ctx.lineTo(cx + r * 0.02, cy + r * 0.08);
      ctx.lineTo(cx - r * 0.18, cy + r * 0.95);
      ctx.lineTo(cx + r * 0.55, cy - r * 0.12);
      ctx.lineTo(cx + r * 0.02, cy - r * 0.12);
      ctx.closePath();
      ctx.fill();
    } else if (iconId === 'diamond') {
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.88);
      ctx.lineTo(cx + r * 0.82, cy);
      ctx.lineTo(cx, cy + r * 0.88);
      ctx.lineTo(cx - r * 0.82, cy);
      ctx.closePath();
      ctx.fill();
    } else if (iconId === 'crown') {
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.78, cy + r * 0.52);
      ctx.lineTo(cx - r * 0.85, cy - r * 0.35);
      ctx.lineTo(cx - r * 0.35, cy + r * 0.08);
      ctx.lineTo(cx, cy - r * 0.58);
      ctx.lineTo(cx + r * 0.35, cy + r * 0.08);
      ctx.lineTo(cx + r * 0.85, cy - r * 0.35);
      ctx.lineTo(cx + r * 0.78, cy + r * 0.52);
      ctx.closePath();
      ctx.fill();
    } else if (iconId === 'wave') {
      ctx.lineWidth = Math.max(1.8, r * 0.22);
      for (let row = -1; row <= 1; row += 2) {
        const yOff = cy + row * r * 0.25;
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.75, yOff);
        ctx.bezierCurveTo(
          cx - r * 0.25, yOff - r * 0.45,
          cx + r * 0.25, yOff + r * 0.45,
          cx + r * 0.75, yOff
        );
        ctx.stroke();
      }
    } else if (iconId === 'orbit') {
      ctx.lineWidth = Math.max(1.5, r * 0.16);
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 0.86, r * 0.36, -0.45, 0, Math.PI * 2);
      ctx.stroke();
    } else if (iconId === 'leaf') {
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.6, cy + r * 0.6);
      ctx.quadraticCurveTo(cx - r * 0.7, cy - r * 0.65, cx + r * 0.7, cy - r * 0.7);
      ctx.quadraticCurveTo(cx + r * 0.65, cy + r * 0.7, cx - r * 0.6, cy + r * 0.6);
      ctx.fill();
    } else if (iconId === 'cube') {
      ctx.lineWidth = Math.max(1.4, r * 0.14);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i - Math.PI / 2;
        const px = cx + Math.cos(ang) * r * 0.82;
        const py = cy + Math.sin(ang) * r * 0.82;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx, cy + r * 0.82);
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - r * 0.71, cy - r * 0.41);
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + r * 0.71, cy - r * 0.41);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawLogo(ctx, x, y, size, logo, options) {
    if (!ctx || size <= 0) return;
    const opts = options || {};
    const l = logo || {
      kind: 'vector',
      shape: 'rounded',
      bgColor: '#2563eb',
      fgColor: '#ffffff',
      icon: 'spark',
      text: ''
    };
    const shape = l.shape || 'rounded';
    const engraved = !!opts.engraved;

    ctx.save();
    drawShapePath(ctx, x, y, size, shape);

    if (engraved) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fill();
      ctx.lineWidth = Math.max(1, size * 0.05);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.stroke();
    } else {
      const grad = ctx.createLinearGradient(x, y, x + size, y + size);
      grad.addColorStop(0, l.bgColor || '#2563eb');
      grad.addColorStop(1, l.bgColor || '#2563eb');
      ctx.fillStyle = grad;
      ctx.fill();

      // Subtle top gloss
      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(x, y, size, size * 0.42);
      ctx.restore();
    }

    ctx.save();
    drawShapePath(ctx, x, y, size, shape);
    ctx.clip();

    const fg = engraved ? 'rgba(255,255,255,0.78)' : (l.fgColor || '#ffffff');
    const cx = x + size / 2;
    const cy = y + size / 2;

    if (l.kind === 'drawn' && l.dataUrl) {
      const img = getCachedImage(l.dataUrl);
      if (img && img.complete && img.naturalWidth > 0) {
        const pad = size * 0.1;
        ctx.drawImage(img, x + pad, y + pad, size - pad * 2, size - pad * 2);
      }
    } else {
      const text = String(l.text || '').trim().slice(0, 3);
      const hasIcon = l.icon && l.icon !== 'none';
      if (hasIcon && text) {
        drawVectorIcon(ctx, cx, cy - size * 0.12, size * 0.24, l.icon, fg);
        ctx.fillStyle = fg;
        ctx.font = '800 ' + Math.max(7, Math.round(size * 0.24)) + 'px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, cx, cy + size * 0.24);
      } else if (hasIcon) {
        drawVectorIcon(ctx, cx, cy, size * 0.34, l.icon, fg);
      } else if (text) {
        ctx.fillStyle = fg;
        ctx.font = '800 ' + Math.max(8, Math.round(size * (text.length >= 3 ? 0.32 : 0.4))) + 'px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, cx, cy + size * 0.02);
      }
    }

    ctx.restore();
    ctx.restore();
  }

  function renderLogoToCanvas(canvas, logo, size) {
    if (!canvas) return;
    const s = size || canvas.clientWidth || 36;
    if (s <= 0) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(s * dpr);
    canvas.height = Math.round(s * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, s, s);
    drawLogo(ctx, 1, 1, s - 2, logo, {});
  }

  return {
    drawLogo: drawLogo,
    renderLogoToCanvas: renderLogoToCanvas
  };
})();
