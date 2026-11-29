window.PhoneTycoon = window.PhoneTycoon || {};

window.PhoneTycoon.OfficeRenderer = (function () {
  let canvas = null;
  let ctx = null;
  let stateGetter = null;
  let particles = [];
  let hoveredDeskIndex = -1;
  let mouseX = -1;
  let mouseY = -1;
  let rafId = null;
  let width = 640;
  let height = 380;

  // Normalized desk layouts (x, y in 0..1) for each office tier
  const DESK_SLOTS = {
    0: [
      { x: 0.34, y: 0.56 },
      { x: 0.66, y: 0.56 }
    ],
    1: [
      { x: 0.22, y: 0.44 },
      { x: 0.50, y: 0.44 },
      { x: 0.78, y: 0.44 },
      { x: 0.36, y: 0.72 },
      { x: 0.64, y: 0.72 }
    ],
    2: [
      { x: 0.16, y: 0.36 },
      { x: 0.38, y: 0.36 },
      { x: 0.60, y: 0.36 },
      { x: 0.16, y: 0.60 },
      { x: 0.38, y: 0.60 },
      { x: 0.60, y: 0.60 },
      { x: 0.16, y: 0.82 },
      { x: 0.38, y: 0.82 },
      { x: 0.60, y: 0.82 }
    ],
    3: [
      { x: 0.14, y: 0.32 }, { x: 0.32, y: 0.32 }, { x: 0.50, y: 0.32 }, { x: 0.68, y: 0.32 },
      { x: 0.14, y: 0.54 }, { x: 0.32, y: 0.54 }, { x: 0.50, y: 0.54 }, { x: 0.68, y: 0.54 },
      { x: 0.14, y: 0.76 }, { x: 0.32, y: 0.76 }, { x: 0.50, y: 0.76 }, { x: 0.68, y: 0.76 },
      { x: 0.84, y: 0.54 }, { x: 0.84, y: 0.76 }
    ]
  };

  function resize() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    width = rect.width;
    height = rect.height;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawPlant(px, py, scale) {
    ctx.save();
    ctx.fillStyle = '#c27848';
    ctx.beginPath();
    ctx.arc(px, py, 10 * scale, 0, Math.PI * 2);
    ctx.fill();

    const leafColors = ['#15803d', '#16a34a', '#22c55e'];
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      ctx.fillStyle = leafColors[i % 3];
      ctx.beginPath();
      ctx.ellipse(
        px + Math.cos(ang) * 9 * scale,
        py + Math.sin(ang) * 9 * scale,
        7 * scale,
        4 * scale,
        ang,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBackground(tier, state) {
    // Wall & Floor split
    const wallH = 62;
    ctx.fillStyle = tier === 0 ? '#d6d3d1' : tier === 1 ? '#e2e8f0' : '#f1f5f9';
    ctx.fillRect(0, 0, width, wallH);

    if (tier === 0) {
      // Garage concrete floor
      ctx.fillStyle = '#e7e5e4';
      ctx.fillRect(0, wallH, width, height - wallH);
      // Subtle concrete grid
      ctx.strokeStyle = 'rgba(0,0,0,0.04)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < width; gx += 64) {
        ctx.beginPath(); ctx.moveTo(gx, wallH); ctx.lineTo(gx, height); ctx.stroke();
      }
      for (let gy = wallH; gy < height; gy += 64) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(width, gy); ctx.stroke();
      }
      // Garage shutter door
      const doorW = Math.min(240, width * 0.36);
      const doorX = width * 0.5 - doorW / 2;
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(doorX, 8, doorW, wallH - 8);
      ctx.strokeStyle = '#64748b';
      for (let sy = 16; sy < wallH; sy += 9) {
        ctx.beginPath(); ctx.moveTo(doorX, sy); ctx.lineTo(doorX + doorW, sy); ctx.stroke();
      }
      // Workbench on right
      ctx.fillStyle = '#b45309';
      roundRect(width - 118, wallH + 18, 92, 30, 4);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(width - 102, wallH + 24, 18, 12);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(width - 68, wallH + 23, 24, 14);
    } else {
      // Modern light office parquet / stone floor
      ctx.fillStyle = tier === 1 ? '#f5efe6' : tier === 2 ? '#eef2f6' : '#f8fafc';
      ctx.fillRect(0, wallH, width, height - wallH);

      // Subtle floor planks/tiles
      ctx.strokeStyle = tier === 1 ? 'rgba(180, 130, 80, 0.09)' : 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      const step = tier === 1 ? 36 : 56;
      for (let gy = wallH; gy < height; gy += step) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(width, gy); ctx.stroke();
      }
      if (tier >= 2) {
        for (let gx = 0; gx < width; gx += step) {
          ctx.beginPath(); ctx.moveTo(gx, wallH); ctx.lineTo(gx, height); ctx.stroke();
        }
      }

      // Daylight windows along top wall
      const winCount = tier === 1 ? 3 : 4;
      const winW = Math.min(110, (width - 140) / winCount - 16);
      for (let i = 0; i < winCount; i++) {
        const wx = 44 + i * (winW + 20);
        ctx.fillStyle = '#bae6fd';
        roundRect(wx, 12, winW, 38, 4);
        ctx.fill();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Soft sunlight cone on floor
        const sunGrad = ctx.createLinearGradient(wx, wallH, wx, wallH + 80);
        sunGrad.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
        sunGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.moveTo(wx, wallH);
        ctx.lineTo(wx + winW, wallH);
        ctx.lineTo(wx + winW + 24, wallH + 78);
        ctx.lineTo(wx - 10, wallH + 78);
        ctx.closePath();
        ctx.fill();
      }

      // Potted plants
      drawPlant(32, wallH + 26, 1.0);
      drawPlant(width - 32, height - 30, 1.1);
      if (tier >= 2) {
        drawPlant(width - 34, wallH + 28, 1.0);
      }

      // Showcase cabinet on right for tier 2 & 3 showing released phones!
      if (tier >= 2) {
        const cabX = width - 150;
        const cabY = wallH + 22;
        const cabW = 122;
        const cabH = 92;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        roundRect(cabX, cabY, cabW, cabH, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#475569';
        ctx.font = '700 10px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Вітрина моделей', cabX + cabW / 2, cabY + 14);

        const phones = state && state.phones ? state.phones.slice(-8) : [];
        const DATA = window.PhoneTycoon.DATA;
        for (let p = 0; p < phones.length; p++) {
          const col = p % 4;
          const row = Math.floor(p / 4);
          const px = cabX + 15 + col * 25;
          const py = cabY + 24 + row * 32;
          const PR = window.PhoneTycoon.PhoneRenderer;
          const cObj = (PR && PR.resolveBodyColor)
            ? PR.resolveBodyColor(phones[p].config)
            : DATA.BODY_COLORS.find(function (c) { return c.id === phones[p].config.bodyColor; });
          ctx.fillStyle = cObj ? cObj.hex : '#2563eb';
          roundRect(px, py, 14, 24, 3);
          ctx.fill();
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // R&D Lab table for tier 3
      if (tier >= 3) {
        ctx.fillStyle = '#dbeafe';
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 1.5;
        roundRect(width - 150, wallH + 126, 122, 46, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1e40af';
        ctx.font = '700 10px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('R&D Лабораторія', width - 89, wallH + 153);
      }
    }

    // Wall bottom trim line
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, wallH - 2, width, 3);

    // Company brand plaque on top-left wall
    if (state && state.logo && window.PhoneTycoon.LogoRenderer) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      roundRect(10, 11, 32, 32, 8);
      ctx.fill();
      ctx.stroke();
      window.PhoneTycoon.LogoRenderer.drawLogo(ctx, 13, 14, 26, state.logo, {});
      ctx.restore();
    }
  }

  function drawDeskAndPerson(slot, index, occupant, state, time) {
    const dx = slot.x * width;
    const dy = slot.y * height;
    const deskW = 74;
    const deskH = 38;
    const isHovered = index === hoveredDeskIndex;

    ctx.save();

    // Desk shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
    roundRect(dx - deskW / 2 + 2, dy - deskH / 2 + 4, deskW, deskH, 7);
    ctx.fill();

    // Desk surface
    ctx.fillStyle = state.officeTier === 0 ? '#d9a066' : '#ffffff';
    ctx.strokeStyle = isHovered ? '#2563eb' : '#cbd5e1';
    ctx.lineWidth = isHovered ? 2.5 : 1.5;
    roundRect(dx - deskW / 2, dy - deskH / 2, deskW, deskH, 7);
    ctx.fill();
    ctx.stroke();

    // Monitor on desk
    const hasActiveProj = !!state.activeProject && !state.paused;
    ctx.fillStyle = '#1e293b';
    roundRect(dx - 16, dy - 14, 32, 16, 3);
    ctx.fill();
    // Monitor glow when occupant exists
    if (occupant) {
      const pulse = hasActiveProj ? (0.7 + 0.3 * Math.sin(time * 0.006 + index)) : 0.45;
      ctx.fillStyle = hasActiveProj
        ? 'rgba(59, 130, 246, ' + pulse + ')'
        : 'rgba(148, 163, 184, 0.55)';
      ctx.fillRect(dx - 14, dy - 12, 28, 12);

      // Tiny blueprint/phone sketch if developing
      if (state.activeProject) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(dx + 20, dy - 10, 10, 15);
        ctx.fillStyle = state.brandColor || '#2563eb';
        ctx.fillRect(dx + 22, dy - 8, 6, 9);
      }
    }

    // Chair behind desk (below dy)
    ctx.fillStyle = occupant ? '#475569' : '#cbd5e1';
    roundRect(dx - 13, dy + 16, 26, 12, 5);
    ctx.fill();

    if (occupant) {
      const bob = state.paused ? 0 : Math.sin(time * 0.007 + index * 1.7) * 1.4;
      const py = dy + 18 + bob;

      // Typing hands animation
      const handShift = (!state.paused && hasActiveProj) ? Math.sin(time * 0.022 + index * 2.1) * 2.2 : 0;
      ctx.fillStyle = '#f1c27d';
      ctx.beginPath();
      ctx.arc(dx - 9, dy + 3 + handShift, 3.2, 0, Math.PI * 2);
      ctx.arc(dx + 9, dy + 3 - handShift, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Shoulders / shirt
      ctx.fillStyle = occupant.shirtColor || '#2563eb';
      roundRect(dx - 13, py - 8, 26, 14, 7);
      ctx.fill();

      // Head
      ctx.fillStyle = '#f5cba7';
      ctx.beginPath();
      ctx.arc(dx, py - 9, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15,23,42,0.18)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Hair
      ctx.fillStyle = occupant.hairColor || '#1e293b';
      ctx.beginPath();
      ctx.arc(dx, py - 11.5, 9, Math.PI, Math.PI * 2);
      ctx.fill();

      // Founder crown star badge
      if (occupant.isFounder) {
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(dx + 10, py - 16, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
    return { dx: dx, dy: dy, deskW: deskW, deskH: deskH, occupant: occupant };
  }

  function drawParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.y -= p.vy;
      p.alpha -= 0.014;
      if (p.alpha <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.font = '700 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(p.text, p.x + 1, p.y + 1);
      ctx.fillStyle = p.color || '#2563eb';
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }
  }

  function drawTooltip(deskInfo) {
    if (!deskInfo || !deskInfo.occupant) return;
    const occ = deskInfo.occupant;
    const title = occ.name;
    const sub = occ.roleLabel;
    ctx.save();
    ctx.font = '700 12px "Segoe UI", sans-serif';
    const w1 = ctx.measureText(title).width;
    ctx.font = '500 11px "Segoe UI", sans-serif';
    const w2 = ctx.measureText(sub).width;
    const boxW = Math.max(w1, w2) + 20;
    const boxH = 38;
    let bx = deskInfo.dx - boxW / 2;
    let by = deskInfo.dy - 62;
    if (bx < 8) bx = 8;
    if (bx + boxW > width - 8) bx = width - boxW - 8;
    if (by < 8) by = deskInfo.dy + 40;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    roundRect(bx, by, boxW, boxH, 7);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.font = '700 12px "Segoe UI", sans-serif';
    ctx.fillText(title, bx + 10, by + 16);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 11px "Segoe UI", sans-serif';
    ctx.fillText(sub, bx + 10, by + 30);
    ctx.restore();
  }

  function frame(time) {
    if (!ctx || !stateGetter) {
      rafId = requestAnimationFrame(frame);
      return;
    }
    const state = stateGetter();
    ctx.clearRect(0, 0, width, height);

    const tier = state.officeTier || 0;
    drawBackground(tier, state);

    const slots = DESK_SLOTS[tier] || DESK_SLOTS[0];
    const occupants = [
      {
        name: 'Ви (Засновник)',
        roleLabel: 'Директор і головний інженер',
        shirtColor: state.brandColor || '#2563eb',
        hairColor: '#334155',
        isFounder: true
      }
    ];
    if (state.employees) {
      const roles = window.PhoneTycoon.DATA.EMPLOYEE_ROLES;
      for (let i = 0; i < state.employees.length; i++) {
        const emp = state.employees[i];
        const roleMeta = roles[emp.role];
        occupants.push({
          name: emp.name,
          roleLabel: roleMeta ? roleMeta.label : emp.role,
          shirtColor: roleMeta ? roleMeta.color : '#2563eb',
          hairColor: emp.hairColor || '#1e293b',
          isFounder: false
        });
      }
    }

    hoveredDeskIndex = -1;
    let hoveredInfo = null;
    for (let i = 0; i < slots.length; i++) {
      const occ = i < occupants.length ? occupants[i] : null;
      const dx = slots[i].x * width;
      const dy = slots[i].y * height;
      if (occ && mouseX >= dx - 40 && mouseX <= dx + 40 && mouseY >= dy - 24 && mouseY <= dy + 34) {
        hoveredDeskIndex = i;
      }
      const info = drawDeskAndPerson(slots[i], i, occ, state, time);
      if (i === hoveredDeskIndex) hoveredInfo = info;
    }

    drawParticles();
    if (hoveredInfo) {
      drawTooltip(hoveredInfo);
    }

    rafId = requestAnimationFrame(frame);
  }

  function spawnParticle(text, color, kind) {
    if (!width || !height || !stateGetter) return;
    const state = stateGetter();
    const tier = state.officeTier || 0;
    const slots = DESK_SLOTS[tier] || DESK_SLOTS[0];

    let px = width * 0.5;
    let py = height * 0.5;

    if (kind === 'money') {
      px = width * 0.8 + (Math.random() - 0.5) * 40;
      py = height * 0.28;
    } else {
      const count = Math.min(slots.length, 1 + (state.employees ? state.employees.length : 0));
      const slot = slots[Math.floor(Math.random() * count)];
      px = slot.x * width + (Math.random() - 0.5) * 24;
      py = slot.y * height - 20;
    }

    particles.push({
      x: px,
      y: py,
      vy: 0.55 + Math.random() * 0.35,
      alpha: 1.0,
      text: text,
      color: color || '#2563eb'
    });
    if (particles.length > 24) {
      particles.shift();
    }
  }

  function init(canvasEl, getStateFn) {
    canvas = canvasEl;
    stateGetter = getStateFn;
    resize();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(function () {
        resize();
      });
      if (canvas.parentElement) ro.observe(canvas.parentElement);
    } else {
      window.addEventListener('resize', resize);
    }

    canvas.addEventListener('mousemove', function (e) {
      const r = canvas.getBoundingClientRect();
      mouseX = e.clientX - r.left;
      mouseY = e.clientY - r.top;
    });

    canvas.addEventListener('mouseleave', function () {
      mouseX = -1;
      mouseY = -1;
      hoveredDeskIndex = -1;
    });

    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(frame);
  }

  return {
    init: init,
    resize: resize,
    spawnParticle: spawnParticle
  };
})();
