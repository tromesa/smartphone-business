window.PhoneTycoon = window.PhoneTycoon || {};

window.PhoneTycoon.PhoneRenderer = (function () {
  function roundRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function findById(list, id) {
    for (let i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return list[0];
  }

  function adjustHex(hex, amount) {
    const clean = String(hex || '#2563eb').replace('#', '');
    if (clean.length !== 6) return '#1e293b';
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    function adj(v) {
      if (amount >= 0) return Math.min(255, Math.round(v + (255 - v) * amount));
      return Math.max(0, Math.round(v * (1 + amount)));
    }
    return 'rgb(' + adj(r) + ',' + adj(g) + ',' + adj(b) + ')';
  }

  function resolveBodyColor(config) {
    const DATA = window.PhoneTycoon.DATA;
    if (config && config.bodyColor === 'custom' && config.customBodyHex) {
      const hex = config.customBodyHex;
      return {
        hex: hex,
        darkHex: adjustHex(hex, -0.35),
        highlightHex: adjustHex(hex, 0.35),
        gradientHex: config.customBodyGradient ? (config.customBodyHex2 || null) : null
      };
    }
    const base = findById(DATA.BODY_COLORS, config ? config.bodyColor : null);
    return {
      hex: base.hex,
      darkHex: base.darkHex,
      highlightHex: base.highlightHex,
      gradientHex: (config && config.customBodyGradient && config.customBodyHex2) ? config.customBodyHex2 : null
    };
  }

  function drawLens(ctx, cx, cy, r) {
    ctx.save();
    // Outer ring
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.lineWidth = Math.max(1, r * 0.14);
    ctx.strokeStyle = '#475569';
    ctx.stroke();

    // Inner glass
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.2, 1, cx, cy, r * 0.62);
    g.addColorStop(0, '#38bdf8');
    g.addColorStop(0.45, '#1e3a8a');
    g.addColorStop(1, '#020617');
    ctx.fillStyle = g;
    ctx.fill();

    // Specular glint
    ctx.beginPath();
    ctx.arc(cx - r * 0.22, cy - r * 0.22, Math.max(1, r * 0.18), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fill();
    ctx.restore();
  }

  function drawFront(ctx, x, y, w, h, config, brandColor, screenTier) {
    const colorObj = resolveBodyColor(config);
    const segId = config.segmentId || 'midrange';
    const isFold = screenTier >= 5;
    const cornerR = isFold ? w * 0.1 : segId === 'gaming' ? w * 0.1 : w * 0.14;

    ctx.save();
    // Drop shadow
    ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;

    // Outer chassis frame
    roundRectPath(ctx, x, y, w, h, cornerR);
    ctx.fillStyle = colorObj.darkHex;
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // Thin metallic rim (accented for flagship & gaming)
    ctx.lineWidth = segId === 'flagship' ? 2.5 : 2;
    ctx.strokeStyle = segId === 'flagship' ? '#e2c275' : segId === 'gaming' ? (brandColor || '#2563eb') : colorObj.highlightHex;
    ctx.stroke();

    // Bezel thickness scales with screenTier + slightly thicker on budget
    const budgetPad = segId === 'budget' ? 0.015 : segId === 'flagship' ? -0.008 : 0;
    const bezelSide = Math.max(w * 0.032, (screenTier === 1 ? w * 0.08 : screenTier === 2 ? w * 0.065 : screenTier === 3 ? w * 0.05 : w * 0.04) + w * budgetPad);
    const bezelTopBottom = Math.max(h * 0.028, (screenTier === 1 ? h * 0.095 : screenTier === 2 ? h * 0.06 : screenTier === 3 ? h * 0.045 : h * 0.035) + h * budgetPad);

    // Black glass front
    roundRectPath(ctx, x + 2.5, y + 2.5, w - 5, h - 5, Math.max(4, cornerR - 2));
    ctx.fillStyle = '#0b101b';
    ctx.fill();

    // Screen area
    const sx = x + bezelSide;
    const sy = y + bezelTopBottom;
    const sw = w - bezelSide * 2;
    const sh = h - bezelTopBottom * 2;
    const sr = Math.max(3, cornerR - bezelSide);

    roundRectPath(ctx, sx, sy, sw, sh, sr);
    ctx.save();
    ctx.clip();

    // Wallpaper gradient
    const bgGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
    bgGrad.addColorStop(0, brandColor || '#2563eb');
    bgGrad.addColorStop(0.55, segId === 'gaming' ? '#0f172a' : '#1e293b');
    bgGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(sx, sy, sw, sh);

    // Category-specific wallpaper accents
    if (segId === 'gaming') {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.moveTo(sx, sy + sh * 0.55);
      ctx.lineTo(sx + sw, sy + sh * 0.3);
      ctx.lineTo(sx + sw, sy + sh * 0.42);
      ctx.lineTo(sx, sy + sh * 0.67);
      ctx.closePath();
      ctx.fill();
    } else if (segId === 'flagship') {
      ctx.fillStyle = 'rgba(226, 194, 117, 0.16)';
      ctx.beginPath();
      ctx.arc(sx + sw * 0.5, sy + sh * 0.5, sw * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.arc(sx + sw * 0.78, sy + sh * 0.28, sw * 0.36, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.arc(sx + sw * 0.25, sy + sh * 0.72, sw * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fold crease for tier 5
    if (isFold) {
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(sx + sw * 0.495, sy, sw * 0.01, sh);
    }

    // Time & model name on lockscreen (when large enough)
    if (w >= 55) {
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '700 ' + Math.round(w * 0.16) + 'px "Segoe UI", sans-serif';
      ctx.fillText('12:45', sx + sw / 2, sy + sh * 0.28);

      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.font = '600 ' + Math.max(8, Math.round(w * 0.085)) + 'px "Segoe UI", sans-serif';
      const label = String(config.modelName || 'Smart').slice(0, 14);
      ctx.fillText(label, sx + sw / 2, sy + sh * 0.37);

      // Minimal app icons dock at bottom
      const iconSize = Math.max(4, sw * 0.13);
      const gap = (sw - iconSize * 4) / 5;
      const dockY = sy + sh - iconSize - sw * 0.1;
      const iconColors = ['#3b82f6', '#22c55e', '#f59e0b', '#ec4899'];
      for (let i = 0; i < 4; i++) {
        const ix = sx + gap + i * (iconSize + gap);
        roundRectPath(ctx, ix, dockY, iconSize, iconSize, iconSize * 0.26);
        ctx.fillStyle = iconColors[i];
        ctx.fill();
      }
    }

    // Screen cutouts
    ctx.fillStyle = '#090d16';
    if (screenTier === 1) {
      // Top speaker bar in bezel
      roundRectPath(ctx, x + w * 0.38, y + bezelTopBottom * 0.42, w * 0.24, 3.5, 2);
      ctx.fillStyle = '#334155';
      ctx.fill();
    } else if (screenTier === 2) {
      // Teardrop notch
      ctx.beginPath();
      ctx.arc(sx + sw / 2, sy + Math.max(3, sw * 0.05), Math.max(2.5, sw * 0.055), 0, Math.PI * 2);
      ctx.fill();
    } else if (screenTier === 3) {
      // Punch-hole camera
      ctx.beginPath();
      ctx.arc(sx + sw / 2, sy + Math.max(4, sw * 0.065), Math.max(2, sw * 0.035), 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Dynamic pill island
      const pw = sw * 0.26;
      const ph = Math.max(4, sw * 0.07);
      roundRectPath(ctx, sx + (sw - pw) / 2, sy + Math.max(3, sw * 0.04), pw, ph, ph / 2);
      ctx.fill();
    }

    ctx.restore();

    // Subtle glass glare on front
    const glare = ctx.createLinearGradient(sx, sy, sx + sw * 0.8, sy + sh * 0.6);
    glare.addColorStop(0, 'rgba(255,255,255,0.16)');
    glare.addColorStop(0.5, 'rgba(255,255,255,0.03)');
    glare.addColorStop(1, 'rgba(255,255,255,0)');
    roundRectPath(ctx, sx, sy, sw, sh, sr);
    ctx.fillStyle = glare;
    ctx.fill();

    ctx.restore();
  }

  function drawBack(ctx, x, y, w, h, config, companyName, bodyTier, brandColor, logo) {
    const colorObj = resolveBodyColor(config);
    const segId = config.segmentId || 'midrange';
    const cornerR = segId === 'gaming' ? w * 0.1 : w * 0.14;

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;

    roundRectPath(ctx, x, y, w, h, cornerR);
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    if (colorObj.gradientHex) {
      grad.addColorStop(0, colorObj.hex);
      grad.addColorStop(1, colorObj.gradientHex);
    } else if (bodyTier >= 3 || segId === 'flagship') {
      grad.addColorStop(0, colorObj.highlightHex);
      grad.addColorStop(0.45, colorObj.hex);
      grad.addColorStop(1, colorObj.darkHex);
    } else {
      grad.addColorStop(0, colorObj.hex);
      grad.addColorStop(1, colorObj.darkHex);
    }
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.lineWidth = segId === 'flagship' ? 2.5 : 2;
    ctx.strokeStyle = segId === 'flagship' ? '#e2c275' : colorObj.darkHex;
    ctx.stroke();

    // Glossy glass reflection band for Tier 3+ or flagship
    if (bodyTier >= 3 || segId === 'flagship') {
      ctx.save();
      roundRectPath(ctx, x, y, w, h, cornerR);
      ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.moveTo(x - w * 0.2, y + h * 0.35);
      ctx.lineTo(x + w * 1.2, y + h * 0.08);
      ctx.lineTo(x + w * 1.2, y + h * 0.22);
      ctx.lineTo(x - w * 0.2, y + h * 0.49);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Gaming diagonal accent stripes on back
    if (segId === 'gaming') {
      ctx.save();
      roundRectPath(ctx, x, y, w, h, cornerR);
      ctx.clip();
      ctx.strokeStyle = brandColor || '#2563eb';
      ctx.lineWidth = Math.max(2, w * 0.035);
      ctx.beginPath();
      ctx.moveTo(x + w * 0.15, y + h * 0.55);
      ctx.lineTo(x + w * 0.5, y + h * 0.65);
      ctx.lineTo(x + w * 0.85, y + h * 0.55);
      ctx.stroke();
      ctx.restore();
    }

    // Camera Island
    const layout = config.cameraLayout || 'dual';
    const pad = w * 0.09;
    const camX = x + pad;
    const camY = y + pad;
    const lensScale = segId === 'camera' ? 1.22 : 1.0;
    const lensR = Math.max(3, w * 0.072 * lensScale);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = segId === 'gaming' ? (brandColor || '#2563eb') : segId === 'camera' ? '#e2c275' : 'rgba(255,255,255,0.2)';
    ctx.lineWidth = segId === 'gaming' || segId === 'camera' ? 2 : 1.2;

    if (layout === 'single') {
      const box = w * 0.22;
      roundRectPath(ctx, camX, camY, box, box, box * 0.32);
      ctx.fill();
      ctx.stroke();
      drawLens(ctx, camX + box / 2, camY + box / 2, lensR);
      // Flash next to island
      ctx.beginPath();
      ctx.arc(camX + box + lensR * 0.9, camY + box / 2, lensR * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = '#fef3c7';
      ctx.fill();
    } else if (layout === 'dual') {
      const bw = w * 0.22;
      const bh = w * 0.42;
      roundRectPath(ctx, camX, camY, bw, bh, bw * 0.42);
      ctx.fill();
      ctx.stroke();
      drawLens(ctx, camX + bw / 2, camY + bh * 0.28, lensR * 0.92);
      drawLens(ctx, camX + bw / 2, camY + bh * 0.72, lensR * 0.92);
      ctx.beginPath();
      ctx.arc(camX + bw / 2, camY + bh * 0.5, lensR * 0.26, 0, Math.PI * 2);
      ctx.fillStyle = '#fef3c7';
      ctx.fill();
    } else if (layout === 'triple') {
      const box = w * 0.38;
      roundRectPath(ctx, camX, camY, box, box, box * 0.24);
      ctx.fill();
      ctx.stroke();
      drawLens(ctx, camX + box * 0.29, camY + box * 0.29, lensR * 0.82);
      drawLens(ctx, camX + box * 0.29, camY + box * 0.71, lensR * 0.82);
      drawLens(ctx, camX + box * 0.71, camY + box * 0.5, lensR * 0.82);
      ctx.beginPath();
      ctx.arc(camX + box * 0.71, camY + box * 0.24, lensR * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = '#fef3c7';
      ctx.fill();
    } else {
      // Horizontal camera bar
      const bw = w - pad * 2;
      const bh = w * 0.24;
      roundRectPath(ctx, camX, camY + w * 0.04, bw, bh, bh * 0.36);
      ctx.fill();
      ctx.stroke();
      const cy = camY + w * 0.04 + bh / 2;
      drawLens(ctx, camX + bw * 0.2, cy, lensR * 0.78);
      drawLens(ctx, camX + bw * 0.42, cy, lensR * 0.78);
      drawLens(ctx, camX + bw * 0.64, cy, lensR * 0.78);
      ctx.beginPath();
      ctx.arc(camX + bw * 0.85, cy, lensR * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = '#fef3c7';
      ctx.fill();
    }

    // Company logo & branding on back
    if (w >= 55) {
      if (segId === 'camera') {
        ctx.fillStyle = 'rgba(255,255,255,0.78)';
        ctx.textAlign = 'right';
        ctx.font = '700 ' + Math.max(6, Math.round(w * 0.065)) + 'px "Segoe UI", sans-serif';
        ctx.fillText('PRO OPTICS', x + w - pad, y + pad + 10);
      }
      const LogoRenderer = window.PhoneTycoon.LogoRenderer;
      if (LogoRenderer && logo) {
        const lSize = Math.max(16, Math.round(w * 0.24));
        LogoRenderer.drawLogo(ctx, x + w / 2 - lSize / 2, y + h * 0.56 - lSize / 2, lSize, logo, { engraved: true });
      }
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.textAlign = 'center';
      ctx.font = '700 ' + Math.max(8, Math.round(w * 0.09)) + 'px "Segoe UI", sans-serif';
      ctx.fillText(String(companyName || 'NovaPhone').slice(0, 12), x + w / 2, y + h * 0.74);
    }

    ctx.restore();
  }

  function fillChassisGrad(ctx, x, y, w, h, colorObj) {
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    if (colorObj.gradientHex) {
      grad.addColorStop(0, colorObj.hex);
      grad.addColorStop(1, colorObj.gradientHex);
    } else {
      grad.addColorStop(0, colorObj.highlightHex);
      grad.addColorStop(0.45, colorObj.hex);
      grad.addColorStop(1, colorObj.darkHex);
    }
    return grad;
  }

  function drawWallpaper(ctx, sx, sy, sw, sh, brandColor, modelName, small) {
    const bgGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
    bgGrad.addColorStop(0, brandColor || '#2563eb');
    bgGrad.addColorStop(0.55, '#1e293b');
    bgGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(sx, sy, sw, sh);

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(sx + sw * 0.78, sy + sh * 0.28, Math.min(sw, sh) * 0.34, 0, Math.PI * 2);
    ctx.fill();

    if (!small && sw >= 42) {
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = '700 ' + Math.max(9, Math.round(Math.min(sw, sh) * 0.16)) + 'px "Segoe UI", sans-serif';
      ctx.fillText(String(modelName || 'Nova').slice(0, 14), sx + sw / 2, sy + sh * 0.54);
    }
  }

  function drawTablet(ctx, cssW, cssH, config, brandColor, companyName, bodyTier, screenTier, logo, singleView) {
    if (singleView) {
      const ph = cssH * 0.86;
      const pw = Math.min(cssW * 0.88, ph * 0.74);
      drawFront(ctx, (cssW - pw) / 2, (cssH - ph) / 2, pw, ph, config, brandColor, screenTier);
      return;
    }
    const maxH = cssH * 0.68;
    let pw = maxH * 0.74;
    let ph = maxH;
    const gap = Math.max(12, cssW * 0.05);
    if (pw * 2 + gap > cssW * 0.92) {
      pw = (cssW * 0.92 - gap) / 2;
      ph = pw / 0.74;
    }
    const sx = (cssW - (pw * 2 + gap)) / 2;
    const sy = (cssH - ph) / 2 + 6;
    drawFront(ctx, sx, sy, pw, ph, config, brandColor, screenTier);
    drawBack(ctx, sx + pw + gap, sy, pw, ph, config, companyName, bodyTier, brandColor, logo);
    ctx.fillStyle = '#64748b';
    ctx.font = '600 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Спереду', sx + pw / 2, sy + ph + 15);
    ctx.fillText('Ззаду', sx + pw + gap + pw / 2, sy + ph + 15);
  }

  function drawLaptop(ctx, cssW, cssH, config, brandColor, companyName, logo, singleView) {
    const colorObj = resolveBodyColor(config);
    const scale = singleView ? 0.9 : 0.82;
    const scrW = Math.min(cssW * 0.76 * scale, cssH * 0.84);
    const scrH = scrW * 0.62;
    const baseW = scrW * 1.14;
    const baseH = Math.max(10, scrH * 0.16);
    const sx = (cssW - scrW) / 2;
    const sy = (cssH - scrH - baseH) / 2 + (singleView ? 0 : 8);

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;

    // Lid outer shell
    roundRectPath(ctx, sx, sy, scrW, scrH, 8);
    ctx.fillStyle = fillChassisGrad(ctx, sx, sy, scrW, scrH, colorObj);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2;
    ctx.strokeStyle = colorObj.darkHex;
    ctx.stroke();

    // Inner display
    const pad = Math.max(4, scrW * 0.04);
    roundRectPath(ctx, sx + pad, sy + pad, scrW - pad * 2, scrH - pad * 2, 4);
    ctx.fillStyle = '#0b101b';
    ctx.fill();
    ctx.save();
    roundRectPath(ctx, sx + pad + 2, sy + pad + 2, scrW - pad * 2 - 4, scrH - pad * 2 - 4, 3);
    ctx.clip();
    drawWallpaper(ctx, sx + pad + 2, sy + pad + 2, scrW - pad * 2 - 4, scrH - pad * 2 - 4, brandColor, config.modelName, singleView);
    ctx.restore();

    // Keyboard deck base
    const bx = (cssW - baseW) / 2;
    const by = sy + scrH - 1;
    ctx.beginPath();
    ctx.moveTo(sx, by);
    ctx.lineTo(sx + scrW, by);
    ctx.lineTo(bx + baseW, by + baseH);
    ctx.lineTo(bx, by + baseH);
    ctx.closePath();
    ctx.fillStyle = fillChassisGrad(ctx, bx, by, baseW, baseH, colorObj);
    ctx.fill();
    ctx.strokeStyle = colorObj.darkHex;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Front lip notch
    ctx.fillStyle = '#475569';
    roundRectPath(ctx, cssW / 2 - baseW * 0.1, by + baseH - 4, baseW * 0.2, 3, 1.5);
    ctx.fill();

    if (!singleView) {
      ctx.fillStyle = '#64748b';
      ctx.font = '600 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(companyName || 'Nova').slice(0, 16) + ' • Ноутбук', cssW / 2, by + baseH + 16);
    }
    ctx.restore();
  }

  function drawPC(ctx, cssW, cssH, config, brandColor, companyName, logo, singleView) {
    const colorObj = resolveBodyColor(config);
    const th = cssH * (singleView ? 0.84 : 0.72);
    const tw = Math.min(cssW * 0.6, th * 0.56);
    const tx = (cssW - tw) / 2;
    const ty = (cssH - th) / 2 + (singleView ? 0 : 6);

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.2)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;

    // Tower chassis
    roundRectPath(ctx, tx, ty, tw, th, 8);
    ctx.fillStyle = fillChassisGrad(ctx, tx, ty, tw, th, colorObj);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2;
    ctx.strokeStyle = colorObj.darkHex;
    ctx.stroke();

    // Tempered glass side panel
    const gx = tx + tw * 0.14;
    const gy = ty + th * 0.1;
    const gw = tw * 0.72;
    const gh = th * 0.74;
    roundRectPath(ctx, gx, gy, gw, gh, 5);
    ctx.fillStyle = '#0f172a';
    ctx.fill();

    // RGB fans inside glass
    const fanR = Math.max(4, gw * 0.16);
    for (let f = 0; f < 2; f++) {
      const fx = gx + gw * 0.34;
      const fy = gy + gh * (0.28 + f * 0.34);
      ctx.beginPath();
      ctx.arc(fx, fy, fanR, 0, Math.PI * 2);
      ctx.strokeStyle = brandColor || '#2563eb';
      ctx.lineWidth = Math.max(1.5, fanR * 0.25);
      ctx.stroke();
    }
    // GPU bar
    ctx.fillStyle = brandColor || '#2563eb';
    roundRectPath(ctx, gx + gw * 0.15, gy + gh * 0.76, gw * 0.7, Math.max(3, gh * 0.06), 2);
    ctx.fill();

    // Front logo / power LED
    if (!singleView && window.PhoneTycoon.LogoRenderer && logo) {
      window.PhoneTycoon.LogoRenderer.drawLogo(ctx, tx + tw / 2 - 11, ty + th * 0.87, 22, logo, {});
    }

    // Feet
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(tx + tw * 0.12, ty + th, tw * 0.16, 4);
    ctx.fillRect(tx + tw * 0.72, ty + th, tw * 0.16, 4);

    if (!singleView) {
      ctx.fillStyle = '#64748b';
      ctx.font = '600 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(companyName || 'Nova') + ' • Настільний ПК', cssW / 2, ty + th + 18);
    }
    ctx.restore();
  }

  function drawDisplayDevice(ctx, cssW, cssH, config, brandColor, companyName, isTV, singleView) {
    const colorObj = resolveBodyColor(config);
    const ratio = isTV ? 0.57 : 0.6;
    const maxW = cssW * (singleView ? 0.86 : 0.82);
    let sw = maxW;
    let sh = sw * ratio;
    const maxH = cssH * (singleView ? 0.72 : 0.62);
    if (sh > maxH) {
      sh = maxH;
      sw = sh / ratio;
    }
    const sx = (cssW - sw) / 2;
    const sy = (cssH - sh) / 2 - (singleView ? 4 : 0);

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;

    // Stand
    if (isTV) {
      ctx.fillStyle = colorObj.darkHex;
      ctx.fillRect(sx + sw * 0.16, sy + sh, 4, 12);
      ctx.fillRect(sx + sw * 0.84 - 4, sy + sh, 4, 12);
    } else {
      ctx.fillStyle = colorObj.darkHex;
      ctx.fillRect(cssW / 2 - sw * 0.06, sy + sh, sw * 0.12, sh * 0.18);
      roundRectPath(ctx, cssW / 2 - sw * 0.22, sy + sh + sh * 0.16, sw * 0.44, 7, 3);
      ctx.fillStyle = fillChassisGrad(ctx, cssW / 2 - sw * 0.22, sy + sh, sw * 0.44, 7, colorObj);
      ctx.fill();
    }

    // Outer bezel frame
    roundRectPath(ctx, sx, sy, sw, sh, 6);
    ctx.fillStyle = fillChassisGrad(ctx, sx, sy, sw, sh, colorObj);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2;
    ctx.strokeStyle = colorObj.darkHex;
    ctx.stroke();

    const bezel = isTV ? 4 : 6;
    roundRectPath(ctx, sx + bezel, sy + bezel, sw - bezel * 2, sh - bezel * 2 - (isTV ? 2 : 5), 3);
    ctx.save();
    ctx.clip();
    drawWallpaper(ctx, sx + bezel, sy + bezel, sw - bezel * 2, sh - bezel * 2, brandColor, config.modelName, singleView);
    if (isTV && !singleView) {
      // Smart TV app tiles row
      const tileW = sw * 0.13;
      const tileH = sh * 0.16;
      const colors = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b'];
      for (let t = 0; t < 4; t++) {
        roundRectPath(ctx, sx + sw * 0.18 + t * (tileW + 8), sy + sh * 0.68, tileW, tileH, 4);
        ctx.fillStyle = colors[t];
        ctx.fill();
      }
    }
    ctx.restore();

    if (!singleView) {
      ctx.fillStyle = '#64748b';
      ctx.font = '600 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(companyName || 'Nova') + (isTV ? ' • Smart TV' : ' • Монітор'), cssW / 2, sy + sh + 30);
    }
    ctx.restore();
  }

  function drawConsole(ctx, cssW, cssH, config, brandColor, companyName, logo, singleView) {
    const colorObj = resolveBodyColor(config);
    const ch = cssH * (singleView ? 0.78 : 0.66);
    const cw = Math.min(cssW * 0.38, ch * 0.48);
    const cx = cssW * (singleView ? 0.5 : 0.42) - cw / 2;
    const cy = (cssH - ch) / 2 + (singleView ? 0 : 6);

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.2)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;

    // Console main body
    roundRectPath(ctx, cx, cy, cw, ch, 9);
    ctx.fillStyle = fillChassisGrad(ctx, cx, cy, cw, ch, colorObj);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2;
    ctx.strokeStyle = colorObj.darkHex;
    ctx.stroke();

    // Glowing LED strip
    ctx.fillStyle = brandColor || '#2563eb';
    roundRectPath(ctx, cx + cw * 0.44, cy + 10, Math.max(3, cw * 0.1), ch - 20, 2);
    ctx.fill();

    if (window.PhoneTycoon.LogoRenderer && logo && cw >= 28) {
      window.PhoneTycoon.LogoRenderer.drawLogo(ctx, cx + cw * 0.14, cy + 12, Math.min(20, cw * 0.25), logo, { engraved: true });
    }

    // Matching Gamepad beside console (in dual/large view)
    if (!singleView) {
      const gx = cx + cw + 22;
      const gy = cy + ch * 0.55;
      const gw = Math.min(86, cssW * 0.24);
      const gh = gw * 0.58;
      roundRectPath(ctx, gx, gy, gw, gh, gh * 0.45);
      ctx.fillStyle = fillChassisGrad(ctx, gx, gy, gw, gh, colorObj);
      ctx.fill();
      ctx.strokeStyle = colorObj.darkHex;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Sticks & buttons
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(gx + gw * 0.28, gy + gh * 0.52, gh * 0.16, 0, Math.PI * 2);
      ctx.arc(gx + gw * 0.72, gy + gh * 0.52, gh * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = brandColor || '#2563eb';
      ctx.beginPath();
      ctx.arc(gx + gw * 0.5, gy + gh * 0.36, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#64748b';
      ctx.font = '600 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(companyName || 'Nova') + ' • Ігрова консоль', cssW / 2, cy + ch + 18);
    }
    ctx.restore();
  }

  function drawHeadset(ctx, cssW, cssH, config, brandColor, companyName, logo, singleView) {
    const colorObj = resolveBodyColor(config);
    const size = Math.min(cssW, cssH) * (singleView ? 0.8 : 0.7);
    const cx = cssW / 2;
    const cy = cssH / 2 + (singleView ? 4 : 8);
    const r = size * 0.42;

    ctx.save();
    // Headband arch
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 1.08, Math.PI * -0.08);
    ctx.lineWidth = Math.max(6, size * 0.095);
    ctx.lineCap = 'round';
    ctx.strokeStyle = colorObj.hex;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 1.15, Math.PI * -0.15);
    ctx.lineWidth = Math.max(3, size * 0.04);
    ctx.strokeStyle = brandColor || '#2563eb';
    ctx.stroke();

    // Left & Right earcups
    const cupW = size * 0.22;
    const cupH = size * 0.36;
    const leftX = cx - r - cupW * 0.35;
    const rightX = cx + r - cupW * 0.65;
    const cupY = cy - cupH * 0.15;

    // Cushions
    ctx.fillStyle = '#1e293b';
    roundRectPath(ctx, leftX + cupW * 0.45, cupY + 3, cupW * 0.6, cupH - 6, 8);
    ctx.fill();
    roundRectPath(ctx, rightX - cupW * 0.05, cupY + 3, cupW * 0.6, cupH - 6, 8);
    ctx.fill();

    // Outer cups
    ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
    ctx.shadowBlur = 10;
    roundRectPath(ctx, leftX, cupY, cupW, cupH, 10);
    ctx.fillStyle = fillChassisGrad(ctx, leftX, cupY, cupW, cupH, colorObj);
    ctx.fill();
    ctx.strokeStyle = colorObj.darkHex;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    roundRectPath(ctx, rightX, cupY, cupW, cupH, 10);
    ctx.fillStyle = fillChassisGrad(ctx, rightX, cupY, cupW, cupH, colorObj);
    ctx.fill();
    ctx.stroke();
    ctx.shadowColor = 'transparent';

    if (!singleView) {
      if (window.PhoneTycoon.LogoRenderer && logo) {
        window.PhoneTycoon.LogoRenderer.drawLogo(ctx, rightX + cupW * 0.18, cupY + cupH * 0.34, cupW * 0.64, logo, { engraved: true });
      }
      ctx.fillStyle = '#64748b';
      ctx.font = '600 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(companyName || 'Nova') + ' • Гарнітура', cssW / 2, cy + r * 0.95);
    }
    ctx.restore();
  }

  function drawMiniDevice(ctx, cx, cy, boxW, boxH, config, brandColor, companyName, logo) {
    const devType = (config && config.deviceType) || 'phone';
    ctx.save();
    ctx.translate(cx - boxW / 2, cy - boxH / 2);
    if (devType === 'phone') {
      const mph = boxH;
      const mpw = mph * 0.5;
      drawBack(ctx, (boxW - mpw) / 2, 0, mpw, mph, config, companyName, 2, brandColor, null);
    } else if (devType === 'tablet') {
      const mph = boxH;
      const mpw = mph * 0.74;
      drawFront(ctx, (boxW - mpw) / 2, 0, mpw, mph, config, brandColor, 3);
    } else if (devType === 'laptop') {
      drawLaptop(ctx, boxW, boxH, config, brandColor, companyName, logo, true);
    } else if (devType === 'pc') {
      drawPC(ctx, boxW, boxH, config, brandColor, companyName, logo, true);
    } else if (devType === 'monitor') {
      drawDisplayDevice(ctx, boxW, boxH, config, brandColor, companyName, false, true);
    } else if (devType === 'tv') {
      drawDisplayDevice(ctx, boxW, boxH, config, brandColor, companyName, true, true);
    } else if (devType === 'console') {
      drawConsole(ctx, boxW, boxH, config, brandColor, companyName, logo, true);
    } else if (devType === 'headset') {
      drawHeadset(ctx, boxW, boxH, config, brandColor, companyName, logo, true);
    }
    ctx.restore();
  }

  function drawPhone(canvas, config, options) {
    if (!canvas || !config) return;
    const opts = options || {};
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const cssW = opts.width || rect.width || canvas.width || 280;
    const cssH = opts.height || rect.height || canvas.height || 260;

    if (cssW <= 0 || cssH <= 0) return;

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const DATA = window.PhoneTycoon.DATA;
    const Engine = window.PhoneTycoon.Engine;
    const bodyComp = (Engine && Engine.getComponent ? Engine.getComponent('body', config.bodyId) : null) || findById(DATA.COMPONENTS.body, config.bodyId);
    const screenComp = (Engine && Engine.getComponent ? Engine.getComponent('screen', config.screenId) : null) || findById(DATA.COMPONENTS.screen, config.screenId);
    const bodyTier = bodyComp ? bodyComp.tier : 1;
    const screenTier = screenComp ? screenComp.tier : 1;
    const brandColor = opts.brandColor || '#2563eb';
    const companyName = opts.companyName || 'NovaPhone';
    const logo = opts.logo || (Engine && Engine.getState && Engine.getState() ? Engine.getState().logo : null);
    const devType = config.deviceType || 'phone';

    if (!opts.singleView) {
      const seg = findById(DATA.SEGMENTS, config.segmentId);
      const dt = findById(DATA.DEVICE_TYPES || [], devType);
      const badgeTxt = (dt ? dt.name + ' • ' : '') + (seg ? seg.name : '');
      ctx.fillStyle = '#e2e8f0';
      const pillW = Math.min(cssW - 20, Math.max(110, badgeTxt.length * 6.8 + 20));
      roundRectPath(ctx, cssW / 2 - pillW / 2, 4, pillW, 18, 9);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.font = '700 10.5px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(badgeTxt.toUpperCase(), cssW / 2, 16.5);
    }

    if (devType === 'tablet') {
      drawTablet(ctx, cssW, cssH, config, brandColor, companyName, bodyTier, screenTier, logo, opts.singleView);
      return;
    }
    if (devType === 'laptop') {
      drawLaptop(ctx, cssW, cssH, config, brandColor, companyName, logo, opts.singleView);
      return;
    }
    if (devType === 'pc') {
      drawPC(ctx, cssW, cssH, config, brandColor, companyName, logo, opts.singleView);
      return;
    }
    if (devType === 'monitor') {
      drawDisplayDevice(ctx, cssW, cssH, config, brandColor, companyName, false, opts.singleView);
      return;
    }
    if (devType === 'tv') {
      drawDisplayDevice(ctx, cssW, cssH, config, brandColor, companyName, true, opts.singleView);
      return;
    }
    if (devType === 'console') {
      drawConsole(ctx, cssW, cssH, config, brandColor, companyName, logo, opts.singleView);
      return;
    }
    if (devType === 'headset') {
      drawHeadset(ctx, cssW, cssH, config, brandColor, companyName, logo, opts.singleView);
      return;
    }

    if (opts.singleView) {
      const ph = cssH * 0.88;
      const pw = Math.min(cssW * 0.84, ph * (screenTier >= 5 ? 0.68 : 0.5));
      const px = (cssW - pw) / 2;
      const py = (cssH - ph) / 2;
      drawFront(ctx, px, py, pw, ph, config, brandColor, screenTier);
      return;
    }

    const maxPhoneH = cssH * 0.72;
    const aspect = screenTier >= 5 ? 0.64 : 0.49;
    let pw = maxPhoneH * aspect;
    let ph = maxPhoneH;
    const gap = Math.max(14, cssW * 0.06);

    if (pw * 2 + gap > cssW * 0.9) {
      pw = (cssW * 0.9 - gap) / 2;
      ph = pw / aspect;
    }

    const totalW = pw * 2 + gap;
    const startX = (cssW - totalW) / 2;
    const startY = (cssH - ph) / 2 + 4;

    drawFront(ctx, startX, startY, pw, ph, config, brandColor, screenTier);
    drawBack(ctx, startX + pw + gap, startY, pw, ph, config, companyName, bodyTier, brandColor, logo);

    // Captions
    ctx.fillStyle = '#64748b';
    ctx.font = '600 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Спереду', startX + pw / 2, startY + ph + 15);
    ctx.fillText('Ззаду', startX + pw + gap + pw / 2, startY + ph + 15);
  }

  return {
    drawPhone: drawPhone,
    drawMiniDevice: drawMiniDevice,
    resolveBodyColor: resolveBodyColor
  };
})();
