window.PhoneTycoon = window.PhoneTycoon || {};

window.PhoneTycoon.WorldMapRenderer = (function () {
  // Stylized world continent polygons in normalized [0..1] map coordinates
  const CONTINENTS = [
    // North America
    [[0.07, 0.16], [0.16, 0.12], [0.27, 0.13], [0.32, 0.21], [0.28, 0.30], [0.24, 0.39], [0.20, 0.45], [0.18, 0.49], [0.15, 0.44], [0.12, 0.35], [0.08, 0.25]],
    // Greenland
    [[0.33, 0.08], [0.41, 0.07], [0.43, 0.14], [0.37, 0.18], [0.34, 0.13]],
    // South America
    [[0.23, 0.51], [0.31, 0.52], [0.38, 0.61], [0.35, 0.72], [0.30, 0.84], [0.26, 0.88], [0.24, 0.75], [0.22, 0.61]],
    // Europe
    [[0.44, 0.22], [0.50, 0.17], [0.58, 0.17], [0.60, 0.25], [0.58, 0.32], [0.52, 0.35], [0.46, 0.34], [0.44, 0.28]],
    // UK & Ireland
    [[0.455, 0.24], [0.478, 0.24], [0.478, 0.285], [0.455, 0.285]],
    // Africa
    [[0.45, 0.39], [0.54, 0.38], [0.60, 0.44], [0.63, 0.52], [0.59, 0.66], [0.55, 0.76], [0.50, 0.75], [0.47, 0.61], [0.43, 0.49]],
    // Asia
    [[0.58, 0.17], [0.72, 0.14], [0.88, 0.17], [0.92, 0.25], [0.85, 0.33], [0.81, 0.42], [0.76, 0.48], [0.71, 0.52], [0.67, 0.48], [0.64, 0.47], [0.60, 0.43], [0.59, 0.32]],
    // Japan
    [[0.845, 0.34], [0.868, 0.335], [0.862, 0.395], [0.842, 0.388]],
    // Maritime SE Asia
    [[0.75, 0.54], [0.81, 0.54], [0.83, 0.59], [0.77, 0.59]],
    // Australia
    [[0.78, 0.68], [0.87, 0.66], [0.91, 0.74], [0.88, 0.82], [0.80, 0.81], [0.77, 0.74]]
  ];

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

  function drawLabelPill(ctx, cx, py, text, bg, fg, border) {
    ctx.save();
    ctx.font = '700 10.5px "Segoe UI", sans-serif';
    const tw = ctx.measureText(text).width;
    const pw = tw + 12;
    const ph = 18;
    const px = Math.max(4, Math.min(ctx.canvas._cssW - pw - 4, cx - pw / 2));
    const ly = py < 26 ? py + 11 : py - 24;

    ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
    ctx.shadowBlur = 4;
    roundRectPath(ctx, px, ly, pw, ph, 5);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.fillText(text, px + pw / 2, ly + 12.5);
    ctx.restore();
  }

  function getNormalizedCoords(canvas, clientX, clientY) {
    if (!canvas) return { x: 0.5, y: 0.45 };
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return { x: 0.5, y: 0.45 };
    const nx = Math.max(0.03, Math.min(0.97, (clientX - rect.left) / rect.width));
    const ny = Math.max(0.06, Math.min(0.94, (clientY - rect.top) / rect.height));
    return {
      x: Math.round(nx * 1000) / 1000,
      y: Math.round(ny * 1000) / 1000
    };
  }

  function findNearestPreset(x, y) {
    const DATA = window.PhoneTycoon.DATA;
    const list = (DATA && DATA.WORLD_COUNTRY_PRESETS) || [];
    let best = null;
    let bestDist = 0.065;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const dx = p.x - x;
      const dy = (p.y - y) * 1.45; // account for ~2.3:1 map aspect ratio
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  }

  function drawWorldMap(canvas, state, selectedPoint, options) {
    if (!canvas || !state) return;
    const opts = options || {};
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const cssW = rect.width || canvas.width || 620;
    const cssH = rect.height || canvas.height || 250;
    if (cssW <= 0 || cssH <= 0) return;

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    const ctx = canvas.getContext('2d');
    ctx.canvas._cssW = cssW;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    // Ocean backdrop
    const sea = ctx.createLinearGradient(0, 0, 0, cssH);
    sea.addColorStop(0, '#e0f2fe');
    sea.addColorStop(0.5, '#dbeafe');
    sea.addColorStop(1, '#bfdbfe');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, cssW, cssH);

    // Subtle lat/lon gridlines
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.09)';
    ctx.lineWidth = 1;
    for (let gx = 0.1; gx < 1; gx += 0.1) {
      ctx.beginPath();
      ctx.moveTo(gx * cssW, 0);
      ctx.lineTo(gx * cssW, cssH);
      ctx.stroke();
    }
    for (let gy = 0.2; gy < 1; gy += 0.2) {
      ctx.beginPath();
      ctx.moveTo(0, gy * cssH);
      ctx.lineTo(cssW, gy * cssH);
      ctx.stroke();
    }

    // Continents
    ctx.save();
    for (let c = 0; c < CONTINENTS.length; c++) {
      const poly = CONTINENTS[c];
      ctx.beginPath();
      ctx.moveTo(poly[0][0] * cssW, poly[0][1] * cssH);
      for (let p = 1; p < poly.length; p++) {
        ctx.lineTo(poly[p][0] * cssW, poly[p][1] * cssH);
      }
      ctx.closePath();
      ctx.fillStyle = '#dcfce7';
      ctx.fill();
      ctx.strokeStyle = '#86efac';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.restore();

    const brandColor = state.brandColor || '#2563eb';
    const hq = state.hqCoords || { x: 0.565, y: 0.295 };
    const hqX = hq.x * cssW;
    const hqY = hq.y * cssH;
    const offices = state.worldOffices || [];

    // Curved network arcs from HQ to each regional office
    ctx.save();
    ctx.strokeStyle = brandColor;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 4]);
    for (let i = 0; i < offices.length; i++) {
      const o = offices[i];
      const ox = o.x * cssW;
      const oy = o.y * cssH;
      const midX = (hqX + ox) / 2;
      const dist = Math.hypot(ox - hqX, oy - hqY);
      const midY = Math.min(hqY, oy) - Math.min(48, dist * 0.24);
      ctx.beginPath();
      ctx.moveTo(hqX, hqY);
      ctx.quadraticCurveTo(midX, midY, ox, oy);
      ctx.stroke();
    }
    ctx.restore();

    // Draw regional office pins
    for (let i = 0; i < offices.length; i++) {
      const o = offices[i];
      const ox = o.x * cssW;
      const oy = o.y * cssH;

      ctx.beginPath();
      ctx.arc(ox, oy, 7, 0, Math.PI * 2);
      ctx.fillStyle = brandColor;
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      drawLabelPill(ctx, ox, oy, o.country, '#ffffff', '#0f172a', brandColor);
    }

    // Draw HQ pin
    ctx.save();
    ctx.beginPath();
    ctx.arc(hqX, hqY, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#facc15';
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.font = '700 10px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', hqX, hqY + 3.5);
    ctx.restore();

    drawLabelPill(ctx, hqX, hqY, '★ ' + (state.hqCountry || 'Україна') + ' (HQ)', '#0f172a', '#ffffff', '#facc15');

    // Draw current placement / edit target pin
    if (selectedPoint && isFinite(selectedPoint.x) && isFinite(selectedPoint.y)) {
      const sx = selectedPoint.x * cssW;
      const sy = selectedPoint.y * cssH;
      ctx.save();
      ctx.beginPath();
      ctx.arc(sx, sy, 13, 0, Math.PI * 2);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#dc2626';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.restore();

      const draftName = String(opts.draftCountry || '').trim();
      const labelTxt = opts.mode === 'hq'
        ? ('★ Новий HQ: ' + (draftName || (state.hqCountry || 'Україна')))
        : ('📍 ' + (draftName || 'Оберіть країну'));
      drawLabelPill(ctx, sx, sy + (Math.hypot(sx - hqX, sy - hqY) < 28 ? 26 : 0), labelTxt, '#dc2626', '#ffffff', '#ffffff');
    }
  }

  return {
    drawWorldMap: drawWorldMap,
    getNormalizedCoords: getNormalizedCoords,
    findNearestPreset: findNearestPreset
  };
})();
