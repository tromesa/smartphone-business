window.PhoneTycoon = window.PhoneTycoon || {};

window.PhoneTycoon.BoxRenderer = (function () {
  function isLightColor(hex) {
    const c = String(hex || '#f8fafc').replace('#', '');
    if (c.length !== 6) return true;
    const r = parseInt(c.slice(0, 2), 16);
    const g = parseInt(c.slice(2, 4), 16);
    const b = parseInt(c.slice(4, 6), 16);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.6;
  }

  function shadeColor(hex, factor) {
    const c = String(hex || '#f8fafc').replace('#', '');
    if (c.length !== 6) return '#cbd5e1';
    const r = Math.max(0, Math.min(255, Math.round(parseInt(c.slice(0, 2), 16) * factor)));
    const g = Math.max(0, Math.min(255, Math.round(parseInt(c.slice(2, 4), 16) * factor)));
    const b = Math.max(0, Math.min(255, Math.round(parseInt(c.slice(4, 6), 16) * factor)));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawMiniPhoneSilhouette(ctx, cx, cy, pw, ph, phoneConfig) {
    const DATA = window.PhoneTycoon.DATA;
    const PhoneRenderer = window.PhoneTycoon.PhoneRenderer;
    const colorObj = (PhoneRenderer && PhoneRenderer.resolveBodyColor)
      ? PhoneRenderer.resolveBodyColor(phoneConfig)
      : (DATA.BODY_COLORS.find(function (c) { return c.id === phoneConfig.bodyColor; }) || DATA.BODY_COLORS[0]);
    const x = cx - pw / 2;
    const y = cy - ph / 2;

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.25)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;

    roundRectPath(ctx, x, y, pw, ph, pw * 0.14);
    const g = ctx.createLinearGradient(x, y, x + pw, y + ph);
    if (colorObj.gradientHex) {
      g.addColorStop(0, colorObj.hex);
      g.addColorStop(1, colorObj.gradientHex);
    } else {
      g.addColorStop(0, colorObj.highlightHex);
      g.addColorStop(0.45, colorObj.hex);
      g.addColorStop(1, colorObj.darkHex);
    }
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = colorObj.darkHex;
    ctx.stroke();

    // Camera bump
    const layout = phoneConfig.cameraLayout || 'dual';
    const pad = pw * 0.11;
    const camX = x + pad;
    const camY = y + pad;
    ctx.fillStyle = '#0f172a';
    if (layout === 'bar') {
      roundRectPath(ctx, camX, camY, pw - pad * 2, pw * 0.24, 4);
    } else if (layout === 'triple') {
      roundRectPath(ctx, camX, camY, pw * 0.38, pw * 0.38, 4);
    } else if (layout === 'dual') {
      roundRectPath(ctx, camX, camY, pw * 0.22, pw * 0.4, 4);
    } else {
      roundRectPath(ctx, camX, camY, pw * 0.24, pw * 0.24, 4);
    }
    ctx.fill();
    ctx.restore();
  }

  function drawBox(canvas, phoneConfig, options) {
    if (!canvas || !phoneConfig) return;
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
    const LogoRenderer = window.PhoneTycoon.LogoRenderer;
    const box = phoneConfig.box || {
      style: 'minimal',
      cover: 'phone',
      color: '#f8fafc',
      accentColor: opts.brandColor || '#2563eb',
      extras: ['cable']
    };

    const style = box.style || 'minimal';
    const cover = box.cover || 'phone';
    const baseHex = box.color || '#f8fafc';
    const accent = box.accentColor || opts.brandColor || '#2563eb';
    const light = isLightColor(baseHex);
    const fgText = light ? '#0f172a' : '#ffffff';
    const mutedText = light ? '#475569' : 'rgba(255,255,255,0.72)';

    // Box geometry adapted to device type
    const devType = phoneConfig.deviceType || 'phone';
    const isWideBox = (devType === 'tv' || devType === 'monitor' || devType === 'laptop' || devType === 'console');
    const depthX = style === 'luxury' ? 24 : style === 'eco' ? 12 : 18;
    const depthY = style === 'luxury' ? 14 : style === 'eco' ? 7 : 10;
    const boxH = isWideBox ? Math.min(cssH * 0.56, 150) : Math.min(cssH * 0.72, 200);
    const boxW = isWideBox ? Math.min(cssW * 0.72, boxH * 1.25) : Math.min(cssW * 0.56, boxH * 0.66);
    const bx = (cssW - boxW - depthX) / 2;
    const by = (cssH - boxH - 22) / 2 + depthY * 0.4;

    // Floor shadow
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.beginPath();
    ctx.ellipse(bx + (boxW + depthX) * 0.5, by + boxH + 6, (boxW + depthX) * 0.54, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Top bevel face (3D depth)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + depthX, by - depthY);
    ctx.lineTo(bx + boxW + depthX, by - depthY);
    ctx.lineTo(bx + boxW, by);
    ctx.closePath();
    ctx.fillStyle = shadeColor(baseHex, 0.92);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,23,42,0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Right side spine (3D depth)
    ctx.beginPath();
    ctx.moveTo(bx + boxW, by);
    ctx.lineTo(bx + boxW + depthX, by - depthY);
    ctx.lineTo(bx + boxW + depthX, by + boxH - depthY);
    ctx.lineTo(bx + boxW, by + boxH);
    ctx.closePath();
    ctx.fillStyle = shadeColor(baseHex, 0.8);
    ctx.fill();
    ctx.stroke();

    // Side spine text
    ctx.save();
    ctx.translate(bx + boxW + depthX * 0.52, by + boxH * 0.5 - depthY * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = mutedText;
    ctx.font = '700 9px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(phoneConfig.modelName || 'NovaPhone').slice(0, 18), 0, 0);
    ctx.restore();

    // Front lid face
    roundRectPath(ctx, bx, by, boxW, boxH, 6);
    ctx.fillStyle = baseHex;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = light ? '#cbd5e1' : 'rgba(255,255,255,0.22)';
    ctx.stroke();

    ctx.save();
    roundRectPath(ctx, bx, by, boxW, boxH, 6);
    ctx.clip();

    // Style treatments
    if (style === 'eco') {
      ctx.fillStyle = 'rgba(22, 163, 74, 0.12)';
      ctx.fillRect(bx, by + boxH - 18, boxW, 18);
      ctx.fillStyle = '#15803d';
      ctx.font = '800 8.5px "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('♻ ECO PACK', bx + boxW - 8, by + 14);
    } else if (style === 'luxury') {
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(bx + 7, by + 7, boxW - 14, boxH - 14);
      // Specular sheen
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.beginPath();
      ctx.moveTo(bx, by + boxH * 0.35);
      ctx.lineTo(bx + boxW, by + boxH * 0.05);
      ctx.lineTo(bx + boxW, by + boxH * 0.16);
      ctx.lineTo(bx, by + boxH * 0.46);
      ctx.closePath();
      ctx.fill();
    } else if (style === 'gaming') {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + boxW * 0.45, by);
      ctx.lineTo(bx, by + boxH * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(bx + boxW, by + boxH);
      ctx.lineTo(bx + boxW * 0.55, by + boxH);
      ctx.lineTo(bx + boxW, by + boxH * 0.75);
      ctx.closePath();
      ctx.fill();
    }

    // Top company badge on lid
    const companyName = String(opts.companyName || 'NovaPhone');
    if (LogoRenderer && opts.logo) {
      LogoRenderer.drawLogo(ctx, bx + 10, by + 10, 18, opts.logo, {});
    }
    ctx.fillStyle = mutedText;
    ctx.font = '700 9.5px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(companyName.slice(0, 13), bx + (opts.logo ? 32 : 10), by + 22);

    // Center cover artwork
    const centerX = bx + boxW / 2;
    const centerY = by + boxH * 0.51;
    const devTypeObj = (DATA.DEVICE_TYPES || []).find(function (d) { return d.id === devType; });
    const coverLabel = devTypeObj ? devTypeObj.coverLabel : 'SMARTPHONE';
    if (cover === 'phone') {
      const PhoneRenderer = window.PhoneTycoon.PhoneRenderer;
      if (PhoneRenderer && PhoneRenderer.drawMiniDevice) {
        PhoneRenderer.drawMiniDevice(ctx, centerX, centerY - 2, boxW * 0.74, boxH * 0.5, phoneConfig, accent, companyName, opts.logo);
      } else {
        const mph = boxH * 0.5;
        const mpw = mph * 0.5;
        drawMiniPhoneSilhouette(ctx, centerX, centerY - 4, mpw, mph, phoneConfig);
      }
    } else if (cover === 'logo') {
      const lSize = Math.min(boxW * 0.48, boxH * 0.42, 56);
      if (LogoRenderer && opts.logo) {
        LogoRenderer.drawLogo(ctx, centerX - lSize / 2, centerY - lSize / 2 - 4, lSize, opts.logo, {});
      }
    } else {
      // Minimal typography cover
      ctx.fillStyle = style === 'luxury' ? '#d4af37' : accent;
      ctx.fillRect(centerX - 18, centerY - 22, 36, 3);
      ctx.fillStyle = fgText;
      ctx.textAlign = 'center';
      ctx.font = '800 13px "Segoe UI", sans-serif';
      ctx.fillText(String(phoneConfig.modelName || 'Nova').slice(0, 14), centerX, centerY + 2);
      ctx.fillStyle = mutedText;
      ctx.font = '600 9px "Segoe UI", sans-serif';
      ctx.fillText(coverLabel, centerX, centerY + 16);
    }

    // Bottom model name on lid (unless text cover already placed it prominently)
    if (cover !== 'text') {
      ctx.fillStyle = fgText;
      ctx.textAlign = 'center';
      ctx.font = '800 11px "Segoe UI", sans-serif';
      ctx.fillText(String(phoneConfig.modelName || 'Nova One').slice(0, 16), centerX, by + boxH - 13);
    }

    ctx.restore();
    ctx.restore();

    // Extras strip at bottom of canvas
    const extras = box.extras || [];
    const labels = extras.map(function (id) {
      const item = DATA.BOX_EXTRAS.find(function (e) { return e.id === id; });
      return item ? item.name.split(' ')[0] : id;
    });
    const summaryText = labels.length > 0 ? ('У коробці: ' + labels.join(' • ')) : 'Лише смартфон у коробці';
    ctx.fillStyle = '#64748b';
    ctx.font = '600 10.5px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(summaryText.slice(0, 48), cssW / 2, cssH - 7);
  }

  return {
    drawBox: drawBox
  };
})();
