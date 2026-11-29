window.PhoneTycoon = window.PhoneTycoon || {};

window.PhoneTycoon.ChartRenderer = (function () {
  function setupCanvas(canvas) {
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const w = rect.width || 360;
    const h = rect.height || 170;
    if (w <= 0 || h <= 0) return null;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  function formatCompactMoney(val) {
    const abs = Math.abs(val);
    const sign = val < 0 ? '-' : '';
    if (abs >= 1000000) return sign + '$' + (abs / 1000000).toFixed(1) + 'M';
    if (abs >= 1000) return sign + '$' + Math.round(abs / 1000) + 'k';
    return sign + '$' + Math.round(abs);
  }

  function drawFinanceChart(canvas, history) {
    const info = setupCanvas(canvas);
    if (!info) return;
    const ctx = info.ctx;
    const w = info.w;
    const h = info.h;

    ctx.clearRect(0, 0, w, h);

    if (!history || history.length < 2) {
      ctx.fillStyle = '#64748b';
      ctx.font = '500 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Графік з’явиться після 2 тижнів роботи компанії', w / 2, h / 2);
      return;
    }

    const data = history.slice(-24);
    const padL = 52;
    const padR = 14;
    const padT = 16;
    const padB = 26;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    let minVal = 0;
    let maxVal = 1000;
    for (let i = 0; i < data.length; i++) {
      if (data[i].cash > maxVal) maxVal = data[i].cash;
      if (data[i].netProfit > maxVal) maxVal = data[i].netProfit;
      if (data[i].cash < minVal) minVal = data[i].cash;
      if (data[i].netProfit < minVal) minVal = data[i].netProfit;
    }
    const range = Math.max(1000, maxVal - minVal);
    minVal = minVal - range * 0.08;
    maxVal = maxVal + range * 0.1;

    function yFor(val) {
      return padT + plotH - ((val - minVal) / (maxVal - minVal)) * plotH;
    }

    // Grid lines
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.font = '500 10.5px "Segoe UI", sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'right';

    for (let g = 0; g <= 3; g++) {
      const val = minVal + ((maxVal - minVal) * g) / 3;
      const gy = yFor(val);
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(w - padR, gy);
      ctx.stroke();
      ctx.fillText(formatCompactMoney(val), padL - 6, gy + 3.5);
    }

    // Zero line if negative exists
    if (minVal < 0 && maxVal > 0) {
      const zy = yFor(0);
      ctx.strokeStyle = '#94a3b8';
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(padL, zy);
      ctx.lineTo(w - padR, zy);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Cash area + line
    ctx.beginPath();
    for (let i = 0; i < data.length; i++) {
      const px = padL + (i / (data.length - 1)) * plotW;
      const py = yFor(data[i].cash);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Weekly net profit line
    ctx.beginPath();
    for (let i = 0; i < data.length; i++) {
      const px = padL + (i / (data.length - 1)) * plotW;
      const py = yFor(data[i].netProfit);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Legend top-left
    ctx.font = '600 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#2563eb';
    ctx.fillText('● Готівка', padL + 4, 11);
    ctx.fillStyle = '#16a34a';
    ctx.fillText('● Тижневий прибуток', padL + 72, 11);

    // X labels (first & last)
    ctx.fillStyle = '#64748b';
    ctx.font = '500 10.5px "Segoe UI", sans-serif';
    ctx.fillText(data[0].label, padL, h - 6);
    ctx.textAlign = 'right';
    ctx.fillText(data[data.length - 1].label, w - padR, h - 6);
  }

  function drawMarketShareChart(canvas, shares) {
    const info = setupCanvas(canvas);
    if (!info) return;
    const ctx = info.ctx;
    const w = info.w;
    const h = info.h;

    ctx.clearRect(0, 0, w, h);
    if (!shares || shares.length === 0) return;

    const padL = 94;
    const padR = 46;
    const padT = 8;
    const rowH = (h - padT * 2) / shares.length;
    const maxShare = Math.max(35, shares.reduce(function (m, s) { return Math.max(m, s.share); }, 0));

    for (let i = 0; i < shares.length; i++) {
      const item = shares[i];
      const cy = padT + i * rowH + rowH * 0.5;
      const barH = Math.min(18, rowH * 0.56);
      const maxBarW = w - padL - padR;
      const barW = Math.max(3, (item.share / maxShare) * maxBarW);

      // Name
      ctx.fillStyle = item.isPlayer ? '#0f172a' : '#475569';
      ctx.font = (item.isPlayer ? '700' : '600') + ' 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(item.name.slice(0, 13), padL - 10, cy + 4);

      // Track
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(padL, cy - barH / 2, maxBarW, barH);

      // Bar
      ctx.fillStyle = item.color || '#2563eb';
      ctx.fillRect(padL, cy - barH / 2, barW, barH);

      // Value
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 11.5px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(item.share.toFixed(1) + '%', padL + barW + 6, cy + 4);
    }
  }

  return {
    drawFinanceChart: drawFinanceChart,
    drawMarketShareChart: drawMarketShareChart
  };
})();
