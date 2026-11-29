window.PhoneTycoon = window.PhoneTycoon || {};

window.PhoneTycoon.StoreRenderer = (function () {
  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function getHighestOpenStore(state) {
    const DATA = window.PhoneTycoon.DATA;
    const list = (DATA && DATA.OFFICIAL_STORES) || [];
    const opened = (state && state.stores) || [];
    let best = null;
    for (let i = list.length - 1; i >= 0; i--) {
      const def = list[i];
      for (let j = 0; j < opened.length; j++) {
        if (opened[j].id === def.id) {
          best = { def: def, entry: opened[j] };
          return best;
        }
      }
    }
    return null;
  }

  function drawSkyAndPavement(ctx, cssW, cssH, style) {
    const isNight = style === 'neon' || style === 'cube' || style === 'luxury';
    const sky = ctx.createLinearGradient(0, 0, 0, cssH * 0.8);
    if (isNight) {
      sky.addColorStop(0, '#0f172a');
      sky.addColorStop(1, '#1e293b');
    } else if (style === 'none') {
      sky.addColorStop(0, '#f1f5f9');
      sky.addColorStop(1, '#e2e8f0');
    } else {
      sky.addColorStop(0, '#dbeafe');
      sky.addColorStop(1, '#eff6ff');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, cssW, cssH * 0.82);

    // Sidewalk
    const sideY = cssH * 0.82;
    ctx.fillStyle = isNight ? '#334155' : '#cbd5e1';
    ctx.fillRect(0, sideY, cssW, cssH - sideY);
    ctx.fillStyle = isNight ? '#475569' : '#94a3b8';
    ctx.fillRect(0, sideY, cssW, 2);
  }

  function drawShopper(ctx, x, y, shirtColor, accent) {
    ctx.save();
    // Legs
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 7);
    ctx.lineTo(x - 2.5, y);
    ctx.moveTo(x + 2, y - 7);
    ctx.lineTo(x + 2.5, y);
    ctx.stroke();

    // Torso
    roundRectPath(ctx, x - 4.5, y - 16, 9, 10, 3);
    ctx.fillStyle = shirtColor;
    ctx.fill();

    // Head
    ctx.beginPath();
    ctx.arc(x, y - 20, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = '#fde68a';
    ctx.fill();

    // Shopping bag
    ctx.fillStyle = accent || '#2563eb';
    ctx.fillRect(x + 4.5, y - 10, 4.5, 5.5);
    ctx.restore();
  }

  function drawEmptyStorefront(ctx, cssW, cssH) {
    drawSkyAndPavement(ctx, cssW, cssH, 'none');
    const bw = Math.min(cssW * 0.72, 230);
    const bh = cssH * 0.62;
    const bx = (cssW - bw) / 2;
    const by = cssH * 0.82 - bh;

    roundRectPath(ctx, bx, by, bw, bh, 6);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Shutter / closed glass
    roundRectPath(ctx, bx + 12, by + 26, bw - 24, bh - 34, 4);
    ctx.fillStyle = '#e2e8f0';
    ctx.fill();

    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(bx, by, bw, 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 10px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ПАРТНЕРСЬКИЙ РІТЕЙЛ', cssW / 2, by + 13.5);

    ctx.fillStyle = '#475569';
    ctx.font = '600 11px "Segoe UI", sans-serif';
    ctx.fillText('Відкрийте перший офіційний магазин нижче', cssW / 2, by + bh * 0.56);
  }

  function drawStorefront(canvas, state) {
    if (!canvas || !state) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const cssW = rect.width || canvas.width || 320;
    const cssH = rect.height || canvas.height || 145;
    if (cssW <= 0 || cssH <= 0) return;

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const best = getHighestOpenStore(state);
    if (!best) {
      drawEmptyStorefront(ctx, cssW, cssH);
      return;
    }

    const def = best.def;
    const level = Math.max(1, Math.min(3, best.entry.level || 1));
    const style = def.style || 'boutique';
    const brandColor = state.brandColor || '#2563eb';
    const isNight = style === 'neon' || style === 'cube' || style === 'luxury';

    drawSkyAndPavement(ctx, cssW, cssH, style);

    const bw = Math.min(cssW * 0.88, style === 'flagship' || style === 'cube' || style === 'luxury' ? 286 : 254);
    const bh = cssH * 0.72;
    const bx = (cssW - bw) / 2;
    const by = cssH * 0.82 - bh;

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;

    // Building shell
    roundRectPath(ctx, bx, by, bw, bh, style === 'cube' ? 4 : 8);
    if (style === 'luxury') {
      ctx.fillStyle = '#1f2937';
    } else if (style === 'neon') {
      ctx.fillStyle = '#111827';
    } else if (style === 'cube') {
      ctx.fillStyle = '#e0f2fe';
    } else {
      ctx.fillStyle = '#ffffff';
    }
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2;
    ctx.strokeStyle = style === 'luxury' ? '#d97706' : style === 'neon' ? '#06b6d4' : '#94a3b8';
    ctx.stroke();

    // Header fascia banner in brandColor
    const headerH = 24;
    ctx.fillStyle = style === 'luxury' ? '#0f172a' : brandColor;
    roundRectPath(ctx, bx, by, bw, headerH, 6);
    ctx.fill();
    if (style === 'luxury') {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Logo & company name on header
    const LogoRenderer = window.PhoneTycoon.LogoRenderer;
    const compName = String(state.companyName || 'NovaPhone').slice(0, 14);
    if (LogoRenderer && state.logo) {
      LogoRenderer.drawLogo(ctx, bx + 10, by + 3, 18, state.logo, {});
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(compName + ' STORE', bx + 34, by + 16);

    // Level stars on right of fascia
    const stars = '★'.repeat(level);
    ctx.fillStyle = '#fde047';
    ctx.font = '700 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(stars, bx + bw - 10, by + 16);

    // Glass storefront area
    const winX = bx + 10;
    const winY = by + headerH + 6;
    const winW = bw - 20;
    const winH = bh - headerH - 10;

    // Split into left showcase, center door, right showcase
    const doorW = Math.min(34, winW * 0.16);
    const doorX = cssW / 2 - doorW / 2;
    const showcaseW = (winW - doorW - 12) / 2;

    const glassGrad = ctx.createLinearGradient(winX, winY, winX, winY + winH);
    glassGrad.addColorStop(0, isNight ? '#1e293b' : '#f0f9ff');
    glassGrad.addColorStop(1, isNight ? '#0f172a' : '#dbeafe');

    // Left window
    roundRectPath(ctx, winX, winY, showcaseW, winH, 4);
    ctx.fillStyle = glassGrad;
    ctx.fill();
    ctx.strokeStyle = isNight ? '#38bdf8' : '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Right window
    const rightWinX = doorX + doorW + 6;
    roundRectPath(ctx, rightWinX, winY, showcaseW, winH, 4);
    ctx.fillStyle = glassGrad;
    ctx.fill();
    ctx.stroke();

    // Entrance door
    roundRectPath(ctx, doorX, winY + 4, doorW, winH - 4, 3);
    ctx.fillStyle = isNight ? '#0284c7' : '#38bdf8';
    ctx.globalAlpha = 0.35;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = brandColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cssW / 2, winY + 4);
    ctx.lineTo(cssW / 2, winY + winH);
    ctx.stroke();

    // Device display pedestals inside windows
    const PhoneRenderer = window.PhoneTycoon.PhoneRenderer;
    const phones = (state.phones || []).filter(function (p) { return p.active; });
    const displayList = phones.length > 0 ? phones : (state.phones || []);
    const pedY = winY + winH - 12;

    const slots = [
      winX + showcaseW * 0.5,
      rightWinX + showcaseW * 0.5
    ];
    for (let sIdx = 0; sIdx < slots.length; sIdx++) {
      const sx = slots[sIdx];
      // Pedestal
      ctx.fillStyle = isNight ? '#334155' : '#e2e8f0';
      roundRectPath(ctx, sx - 16, pedY, 32, 10, 2);
      ctx.fill();

      const model = displayList[sIdx % Math.max(1, displayList.length)];
      if (model && model.config && PhoneRenderer && PhoneRenderer.drawMiniDevice) {
        PhoneRenderer.drawMiniDevice(ctx, sx, pedY - 21, 34, 34, model.config, brandColor, state.companyName, state.logo);
      } else {
        // Default demo phone silhouette in window
        ctx.fillStyle = brandColor;
        roundRectPath(ctx, sx - 9, pedY - 34, 18, 32, 3);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        roundRectPath(ctx, sx - 7, pedY - 31, 14, 26, 2);
        ctx.fill();
      }
    }

    // Shoppers outside proportional to store level / total stores
    const shopperCount = Math.min(4, 1 + level + ((state.stores || []).length > 2 ? 1 : 0));
    const shirtPalette = ['#2563eb', '#16a34a', '#d97706', '#ec4899'];
    const baseY = cssH * 0.82 + 8;
    for (let k = 0; k < shopperCount; k++) {
      const side = k % 2 === 0 ? -1 : 1;
      const offset = 24 + Math.floor(k / 2) * 32;
      drawShopper(ctx, cssW / 2 + side * offset, baseY, shirtPalette[k % shirtPalette.length], brandColor);
    }

    // Location & count pill at top-right of canvas
    const openCount = (state.stores || []).length;
    const badgeText = def.icon + ' ' + openCount + ' маг.';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    roundRectPath(ctx, cssW - 66, 6, 60, 18, 9);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 10px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(badgeText, cssW - 36, 18);

    ctx.restore();
  }

  return {
    drawStorefront: drawStorefront
  };
})();
