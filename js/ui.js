window.PhoneTycoon = window.PhoneTycoon || {};

window.PhoneTycoon.UI = (function () {
  const DATA = window.PhoneTycoon.DATA;
  const Engine = window.PhoneTycoon.Engine;
  const Audio = window.PhoneTycoon.Audio;
  const PhoneRenderer = window.PhoneTycoon.PhoneRenderer;
  const OfficeRenderer = window.PhoneTycoon.OfficeRenderer;
  const ChartRenderer = window.PhoneTycoon.ChartRenderer;
  const LogoRenderer = window.PhoneTycoon.LogoRenderer;
  const BoxRenderer = window.PhoneTycoon.BoxRenderer;
  const StoreRenderer = window.PhoneTycoon.StoreRenderer;
  const WorldMapRenderer = window.PhoneTycoon.WorldMapRenderer;

  let activeTab = 'models';
  let activeRndSubtab = 'components';
  let selectedStartColor = DATA.BRAND_COLORS[0].hex;
  let selectedStartLogo = JSON.parse(JSON.stringify(DATA.LOGO_PRESETS[0]));
  let startCustomLogos = [];
  let creatorPreviewMode = 'phone'; // 'phone' | 'box'
  let releasePreviewMode = 'phone'; // 'phone' | 'box'
  let lastReleasePayload = null;
  let boxDraft = null;
  let deferredInstallPrompt = null;
  let offlineCached = false;
  let woMode = 'new'; // 'new' | 'hq'
  let woTypeId = 'branch';
  let woSelectedPoint = { x: 0.565, y: 0.295 };
  let woRenamingId = null;
  let activeNewsFilter = 'all';
  let activeFriendsSubtab = 'friends';
  let selectedAllyIcon = '🛡️';
  let selectedAllyFocus = 'sales';

  function normalizeNewsItem(item, s) {
    if (item && typeof item === 'object' && item.headline) return item;
    return {
      id: 'n_str',
      year: (s && s.year) || 2015,
      week: (s && s.week) || 1,
      category: 'company',
      outlet: 'Преса',
      headline: String(item || ''),
      body: '',
      impact: '',
      read: true
    };
  }

  function updateOfflineStatusUI() {
    const isOnline = navigator.onLine !== false;
    const badge = $('hud-offline-badge');
    const statusText = $('offline-status-text');
    if (badge) {
      if (!isOnline) {
        badge.textContent = '✈️ Офлайн';
        badge.className = 'offline-badge';
        badge.classList.remove('hidden');
      } else if (offlineCached) {
        badge.textContent = '✓ Офлайн готово';
        badge.className = 'offline-badge ready';
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    }
    if (statusText) {
      if (!isOnline) {
        statusText.textContent = '✈️ Офлайн-режим: гра працює повністю без інтернету';
      } else if (offlineCached) {
        statusText.textContent = '✓ Гру збережено в кеші — можна грати без інтернету';
      } else if (location.protocol === 'file:') {
        statusText.textContent = '✓ Локальний файл — працює повністю без інтернету';
      } else {
        statusText.textContent = '✓ Прогрес зберігається локально на пристрої';
      }
    }
  }

  function setOfflineCached(val) {
    offlineCached = !!val;
    updateOfflineStatusUI();
  }

  // Logo Modal State
  let logoModalContext = 'game'; // 'start' | 'game'
  let logoModalMode = 'pick'; // 'pick' | 'builder' | 'draw'
  let logoBuilderDraft = null;
  let logoDrawMeta = { name: 'Малюнок 1', shape: 'rounded', bgColor: '#2563eb', brushColor: '#ffffff', brushSize: 8, eraser: false };
  let isDrawingLogo = false;
  let lastDrawPt = null;

  // Draft phone config for Creator modal
  let draft = null;
  let cpState = null;

  function openCustomPartModal(cat, fromCreator) {
    const s = Engine.getState();
    if (!s) return;
    const icon = (DATA.CATEGORY_ICONS && DATA.CATEGORY_ICONS[cat]) || '';
    const label = DATA.CATEGORY_LABELS[cat] || cat;
    const existingCount = ((s.customComponents && s.customComponents[cat]) || []).length + 1;
    const defaultNames = {
      screen: 'VisionDisplay ' + existingCount,
      camera: 'OptiCam ' + existingCount,
      battery: 'PowerCell ' + existingCount,
      body: 'AeroShell ' + existingCount,
      cpu: 'CoreChip ' + existingCount
    };
    const defaults = {
      screen: { name: defaultNames.screen, sizeInch: 6.1, panelType: 'ips', refreshHz: 90 },
      camera: { name: defaultNames.camera, megapixels: 48, lensCount: 2, ois: false },
      battery: { name: defaultNames.battery, capacityMah: 4500, chargeWatts: 33, wireless: false },
      body: { name: defaultNames.body, material: 'alu', slimness: 'slim' },
      cpu: { name: defaultNames.cpu, cores: 8, clockGhz: 2.6, processNm: 7, gpuTier: 'gaming' }
    };

    cpState = {
      cat: cat,
      fromCreator: !!fromCreator,
      params: defaults[cat] || { name: defaultNames[cat] }
    };

    $('cp-title').textContent = icon + ' Створити: ' + label;
    $('cp-subtitle').textContent = 'Налаштуйте параметри, щоб додати власний компонент у виробництво';
    $('cp-name').value = cpState.params.name;
    $('cp-error-msg').textContent = '';

    renderCustomPartFields();
    updateCustomPartPreview();
    openModal('modal-custom-part');
  }

  function addRangeField(container, label, min, max, step, value, unit, onChange) {
    const row = document.createElement('div');
    row.className = 'cp-field-row';
    const head = document.createElement('div');
    head.className = 'cp-field-head';
    const lbl = document.createElement('label');
    lbl.textContent = label + (unit ? ' (' + unit + ')' : '');
    const num = document.createElement('input');
    num.type = 'number';
    num.className = 'cp-inline-num';
    num.min = min;
    num.max = max;
    num.step = step;
    num.value = value;

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = min;
    slider.max = max;
    slider.step = step;
    slider.value = value;

    slider.addEventListener('input', function () {
      const v = Number(slider.value);
      num.value = v;
      onChange(v);
      updateCustomPartPreview();
    });
    num.addEventListener('input', function () {
      const v = Number(num.value);
      if (isFinite(v)) {
        const clamped = Math.max(min, Math.min(max, v));
        slider.value = clamped;
        onChange(clamped);
        updateCustomPartPreview();
      }
    });

    head.appendChild(lbl);
    head.appendChild(num);
    row.appendChild(head);
    row.appendChild(slider);
    container.appendChild(row);
  }

  function addPillField(container, label, options, currentVal, onChange) {
    const row = document.createElement('div');
    row.className = 'cp-field-row';
    const lbl = document.createElement('label');
    lbl.textContent = label;
    lbl.style.fontSize = '12.5px';
    lbl.style.fontWeight = '600';
    const pills = document.createElement('div');
    pills.className = 'pill-grid';

    options.forEach(function (opt) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'select-pill' + (currentVal === opt.value ? ' active' : '');
      btn.textContent = opt.label;
      btn.addEventListener('click', function () {
        Audio.play('click');
        onChange(opt.value);
        renderCustomPartFields();
        updateCustomPartPreview();
      });
      pills.appendChild(btn);
    });

    row.appendChild(lbl);
    row.appendChild(pills);
    container.appendChild(row);
  }

  function addCheckField(container, label, checked, onChange) {
    const lbl = document.createElement('label');
    lbl.className = 'cp-check-row';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = !!checked;
    cb.addEventListener('change', function () {
      onChange(cb.checked);
      updateCustomPartPreview();
    });
    lbl.appendChild(cb);
    lbl.appendChild(document.createTextNode(label));
    container.appendChild(lbl);
  }

  function renderCustomPartFields() {
    if (!cpState) return;
    const box = $('cp-fields');
    box.innerHTML = '';
    const p = cpState.params;
    const cat = cpState.cat;

    if (cat === 'screen') {
      addRangeField(box, 'Діагональ', 5.0, 7.6, 0.1, p.sizeInch, '"', function (v) { p.sizeInch = v; });
      addPillField(box, 'Тип матриці', [
        { value: 'lcd', label: 'LCD' },
        { value: 'ips', label: 'IPS' },
        { value: 'oled', label: 'OLED' },
        { value: 'ltpo', label: 'LTPO AMOLED' },
        { value: 'fold', label: 'Складаний OLED' }
      ], p.panelType, function (v) { p.panelType = v; });
      addPillField(box, 'Частота оновлення', [
        { value: 60, label: '60 Гц' },
        { value: 90, label: '90 Гц' },
        { value: 120, label: '120 Гц' },
        { value: 144, label: '144 Гц' }
      ], p.refreshHz, function (v) { p.refreshHz = v; });
    } else if (cat === 'camera') {
      addRangeField(box, 'Роздільна здатність', 8, 200, 4, p.megapixels, 'МП', function (v) { p.megapixels = v; });
      addPillField(box, 'Кількість модулів', [
        { value: 1, label: '1 об’єктив' },
        { value: 2, label: '2 об’єктиви' },
        { value: 3, label: '3 об’єктиви' },
        { value: 4, label: '4 об’єктиви' }
      ], p.lensCount, function (v) { p.lensCount = v; });
      addCheckField(box, 'Оптична стабілізація (OIS)', p.ois, function (v) { p.ois = v; });
    } else if (cat === 'battery') {
      addRangeField(box, 'Ємність акумулятора', 2500, 7000, 100, p.capacityMah, 'мА·год', function (v) { p.capacityMah = v; });
      addRangeField(box, 'Потужність зарядки', 15, 120, 5, p.chargeWatts, 'Вт', function (v) { p.chargeWatts = v; });
      addCheckField(box, 'Підтримка бездротової зарядки', p.wireless, function (v) { p.wireless = v; });
    } else if (cat === 'body') {
      addPillField(box, 'Матеріал корпусу', [
        { value: 'poly', label: 'Полікарбонат' },
        { value: 'alu', label: 'Алюміній' },
        { value: 'glass', label: 'Скло + Алюміній' },
        { value: 'titan', label: 'Титан + Кераміка' }
      ], p.material, function (v) { p.material = v; });
      addPillField(box, 'Товщина корпусу', [
        { value: 'standard', label: 'Стандарт' },
        { value: 'slim', label: 'Тонкий' },
        { value: 'ultra', label: 'Ультратонкий' }
      ], p.slimness, function (v) { p.slimness = v; });
    } else {
      addRangeField(box, 'Кількість ядер', 4, 12, 2, p.cores, 'ядер', function (v) { p.cores = v; });
      addRangeField(box, 'Тактова частота', 1.6, 4.2, 0.1, p.clockGhz, 'ГГц', function (v) { p.clockGhz = v; });
      addPillField(box, 'Техпроцес', [
        { value: 14, label: '14 нм' },
        { value: 7, label: '7 нм' },
        { value: 5, label: '5 нм' },
        { value: 3, label: '3 нм' }
      ], p.processNm, function (v) { p.processNm = v; });
      addPillField(box, 'Графічний прискорювач', [
        { value: 'basic', label: 'Базове GPU' },
        { value: 'gaming', label: 'Ігрове GPU' },
        { value: 'flagship', label: 'Флагман GPU' }
      ], p.gpuTier, function (v) { p.gpuTier = v; });
    }
  }

  function updateCustomPartPreview() {
    if (!cpState) return;
    const s = Engine.getState();
    const spec = Engine.calcCustomComponent(cpState.cat, cpState.params);
    $('cp-score').textContent = spec.score + ' / 100 (Рівень ' + spec.tier + ')';
    $('cp-score-bar').style.width = spec.score + '%';
    $('cp-unit-cost').textContent = fmtMoney(spec.unitCost) + ' / шт.';
    $('cp-dev-cost').textContent = fmtMoney(spec.devCost);
    $('cp-create-cost').textContent = fmtMoney(spec.createCash) + (spec.createRp > 0 ? ' + ' + spec.createRp + ' RP' : ' (0 RP)');

    const canAfford = s && s.cash >= spec.createCash && s.rp >= spec.createRp;
    $('btn-confirm-cp').disabled = !canAfford;
    if (!s) {
      $('cp-error-msg').textContent = '';
    } else if (s.rp < spec.createRp) {
      $('cp-error-msg').textContent = 'Бракує RP (потрібно ' + spec.createRp + ' RP)';
    } else if (s.cash < spec.createCash) {
      $('cp-error-msg').textContent = 'Бракує грошей (потрібно ' + fmtMoney(spec.createCash) + ')';
    } else {
      $('cp-error-msg').textContent = '';
    }
  }

  function $(id) {
    return document.getElementById(id);
  }

  function fmtMoney(n) {
    const val = Math.round(n || 0);
    if (val < 0) return '-$' + Math.abs(val).toLocaleString('en-US');
    return '$' + val.toLocaleString('en-US');
  }

  function showToast(text, type) {
    const container = $('toast-container');
    if (!container) return;
    const div = document.createElement('div');
    div.className = 'toast' + (type ? ' toast-' + type : '');
    div.textContent = text;
    container.appendChild(div);
    setTimeout(function () {
      if (div.parentNode) div.parentNode.removeChild(div);
    }, 3600);
  }

  function openModal(id) {
    const el = $(id);
    if (el) el.classList.remove('hidden');
  }

  function closeModal(id) {
    const el = $(id);
    if (el) el.classList.add('hidden');
  }

  function generateRandomModelName(companyName, deviceTypeId) {
    const dt = (DATA.DEVICE_TYPES || []).find(function (d) { return d.id === deviceTypeId; });
    const pool = (dt && dt.prefixes) ? dt.prefixes : DATA.MODEL_NAME_PREFIXES;
    const prefix = pool[Math.floor(Math.random() * pool.length)];
    const suffix = DATA.MODEL_NAME_SUFFIXES[Math.floor(Math.random() * DATA.MODEL_NAME_SUFFIXES.length)];
    const shortBrand = (companyName || 'Nova').split(' ')[0].slice(0, 10);
    return (shortBrand + ' ' + prefix + (suffix ? ' ' + suffix : '')).trim();
  }

  function buildDefaultDraft() {
    const s = Engine.getState();
    const getLastUnlocked = function (cat) {
      const unlocked = s.unlockedComponents[cat] || [];
      const list = DATA.COMPONENTS[cat];
      for (let i = list.length - 1; i >= 0; i--) {
        if (unlocked.indexOf(list[i].id) !== -1) return list[i].id;
      }
      return list[0].id;
    };
    return {
      deviceType: 'phone',
      modelName: generateRandomModelName(s.companyName, 'phone'),
      segmentId: 'budget',
      bodyColor: DATA.BODY_COLORS[0].id,
      customBodyHex: DATA.BODY_COLORS[0].hex,
      customBodyGradient: false,
      customBodyHex2: s.brandColor || '#7c3aed',
      cameraLayout: 'dual',
      bodyId: getLastUnlocked('body'),
      screenId: getLastUnlocked('screen'),
      cpuId: getLastUnlocked('cpu'),
      cameraId: getLastUnlocked('camera'),
      batteryId: getLastUnlocked('battery'),
      featureIds: s.unlockedFeatures.slice(0, 2),
      retailPrice: 190,
      marketingId: 'none',
      box: Engine.getDefaultBox(s.brandColor)
    };
  }

  // ---- HUD & STAGE RENDER ----
  function renderHUD() {
    const s = Engine.getState();
    if (!s) return;

    if (LogoRenderer && $('hud-logo-canvas')) {
      LogoRenderer.renderLogoToCanvas($('hud-logo-canvas'), s.logo, 36);
    }
    $('hud-company-name').textContent = s.companyName;

    const office = DATA.OFFICE_TIERS[s.officeTier] || DATA.OFFICE_TIERS[0];
    const maxStaff = Engine.getMaxStaff ? Engine.getMaxStaff() : office.maxStaff;
    $('hud-office-label').textContent = office.name + ' (' + (s.hqCountry || 'Україна') + ') • ' + (1 + s.employees.length) + '/' + maxStaff + ' місць';
    if ($('hud-offices-count-badge')) {
      $('hud-offices-count-badge').textContent = String(1 + (s.worldOffices ? s.worldOffices.length : 0));
    }

    $('hud-cash').textContent = fmtMoney(s.cash);
    const deltaEl = $('hud-cash-delta');
    const net = Math.round(s.lastWeeklyNet || 0);
    deltaEl.textContent = (net >= 0 ? '+' : '') + fmtMoney(net) + '/тиж';
    deltaEl.className = 'kpi-delta ' + (net > 0 ? 'pos' : net < 0 ? 'neg' : 'neutral');

    $('hud-rp').textContent = Math.floor(s.rp) + ' RP';
    $('hud-fans').textContent = s.fans.toLocaleString('en-US');
    $('hud-share').textContent = Engine.getPlayerMarketSharePct().toFixed(1) + '%';

    const quarter = Math.min(4, Math.floor((s.week - 1) / 13) + 1);
    $('hud-date').textContent = s.year + ' • Кв. ' + quarter + ' • Тиж. ' + s.week;

    // Speed buttons
    const speeds = [0, 1, 2, 4];
    for (let i = 0; i < speeds.length; i++) {
      const btn = $('btn-speed-' + speeds[i]);
      const isAct = (speeds[i] === 0 && s.paused) || (!s.paused && s.speed === speeds[i]);
      if (btn) btn.classList.toggle('active', isAct);
    }

    // Trend & Rep
    const trendObj = DATA.TRENDS.find(function (t) { return t.id === s.currentTrend.trendId; }) || DATA.TRENDS[0];
    $('hud-trend-name').textContent = trendObj.name;
    $('hud-rep').textContent = s.reputation;

    // Project overlay
    const projOverlay = $('project-overlay');
    if (s.activeProject) {
      projOverlay.classList.remove('hidden');
      const p = s.activeProject;
      const pct = Math.min(100, Math.round((p.progress / p.totalWork) * 100));
      $('proj-phase').textContent = p.phase;
      $('proj-name').textContent = p.config.modelName;
      $('proj-stats-text').textContent = 'Дизайн: ' + p.designPts + ' • Тех: ' + p.techPts + ' • Баги: ' + p.bugs;
      $('proj-pct').textContent = pct + '%';
      $('proj-bar').style.width = pct + '%';

      const readyBox = $('proj-ready-actions');
      readyBox.classList.toggle('hidden', !s.pendingRelease);
      $('btn-create-phone').disabled = true;
    } else {
      projOverlay.classList.add('hidden');
      $('btn-create-phone').disabled = false;
    }

    // Office upgrade button
    const nextOffice = DATA.OFFICE_TIERS[s.officeTier + 1];
    const officeBtn = $('btn-office-upgrade');
    if (nextOffice) {
      $('btn-office-text').textContent = nextOffice.name + ' (' + fmtMoney(nextOffice.upgradeCost) + ')';
      officeBtn.disabled = false;
    } else {
      $('btn-office-text').textContent = 'Макс. офіс';
      officeBtn.disabled = true;
    }

    // Debt badge
    const debtBadge = $('hud-debt-badge');
    if (s.debt > 0) {
      debtBadge.textContent = fmtMoney(s.debt);
      debtBadge.classList.remove('hidden');
    } else {
      debtBadge.classList.add('hidden');
    }

    // Detailed stats strip
    const wStats = Engine.getWeeklyStats();
    $('stat-weekly-rev').textContent = fmtMoney(wStats.revenue);
    $('stat-weekly-exp').textContent = fmtMoney(wStats.expenses.total);
    const expParts = ['Оренда ' + fmtMoney(wStats.expenses.rent)];
    if (wStats.expenses.salaries > 0) expParts.push('ЗП ' + fmtMoney(wStats.expenses.salaries));
    if (wStats.expenses.stores > 0) expParts.push('Маг. ' + fmtMoney(wStats.expenses.stores));
    if (wStats.expenses.worldOffices > 0) expParts.push('Філії ' + fmtMoney(wStats.expenses.worldOffices));
    if (wStats.expenses.interest > 0) expParts.push('% ' + fmtMoney(wStats.expenses.interest));
    $('stat-exp-detail').textContent = expParts.join(' • ');
    $('stat-dev-rp').textContent = '+' + wStats.rpPerWeek + ' RP • ' + wStats.devSpeed + 'x';
    $('stat-year-tech').textContent = wStats.expectedTech + ' / 100';
    $('stat-total-sold').textContent = wStats.totalPhonesSold.toLocaleString('en-US') + ' шт.';

    // Live News Ticker Bar
    const tickerEl = $('news-ticker-text');
    const unreadBadge = $('news-unread-badge');
    if (tickerEl) {
      const latest = s.news && s.news.length > 0 ? normalizeNewsItem(s.news[0], s) : null;
      if (latest) {
        const catMeta = (DATA.NEWS_CATEGORIES || []).find(function (c) { return c.id === latest.category; });
        const prefix = catMeta && catMeta.id !== 'all' ? catMeta.label + ' • ' : '';
        tickerEl.textContent = '[' + latest.year + ' Т' + latest.week + '] ' + prefix + latest.headline;
      } else {
        tickerEl.textContent = 'Свіжих новин поки немає';
      }
    }
    if (unreadBadge) {
      const cnt = s.unreadNewsCount || 0;
      if (cnt > 0) {
        unreadBadge.textContent = String(cnt);
        unreadBadge.classList.remove('hidden');
      } else {
        unreadBadge.classList.add('hidden');
      }
    }
    if ($('hud-friends-count-badge') && Engine.getPlayerProfile) {
      const prof = Engine.getPlayerProfile();
      $('hud-friends-count-badge').textContent = String((prof && prof.friends) ? prof.friends.length : 0);
    }

    // 2-Player Hotseat Turn Banner
    const coopBar = $('coop-turn-bar');
    if (coopBar && Engine.getCoopStatus) {
      const coop = Engine.getCoopStatus();
      if (coop && coop.active && coop.players && coop.players.length === 2) {
        coopBar.classList.remove('hidden');
        const curP = coop.players[coop.activePlayerIdx];
        const p1 = coop.players[0];
        const p2 = coop.players[1];
        if ($('coop-active-badge')) {
          $('coop-active-badge').textContent = '🎮 Хід: ' + curP.nick + ' (' + curP.companyName + ')';
        }
        if ($('coop-turn-weeks')) {
          $('coop-turn-weeks').textContent = coop.weeksLeftInTurn <= 0
            ? 'Хід завершено — передайте хід!'
            : ('Залишилось ' + coop.weeksLeftInTurn + ' тиж.');
        }
        if ($('coop-score-mini')) {
          $('coop-score-mini').textContent = p1.nick + ': ' + fmtMoney(p1.cash) + ' vs ' + p2.nick + ': ' + fmtMoney(p2.cash);
        }
      } else {
        coopBar.classList.add('hidden');
      }
    }
  }

  function renderActiveSales() {
    const s = Engine.getState();
    if (!s) return;
    const container = $('active-sales-list');
    // Don't destroy active price input while user is typing
    const activeEl = document.activeElement;
    if (activeEl && activeEl.tagName === 'INPUT' && container.contains(activeEl)) {
      return;
    }

    const activePhones = s.phones.filter(function (p) { return p.active; });

    if (activePhones.length === 0) {
      $('active-sales-summary').textContent = 'Немає активних моделей у продажу';
      container.innerHTML = '<div class="empty-inline">Випустіть свій перший смартфон, щоб почати продажі та отримувати щотижневий прибуток.</div>';
      return;
    }

    const totalWeekly = activePhones.reduce(function (sum, p) { return sum + p.lastWeekUnits; }, 0);
    const totalWeeklyRev = activePhones.reduce(function (sum, p) { return sum + p.lastWeekUnits * p.retailPrice; }, 0);
    $('active-sales-summary').textContent =
      activePhones.length + ' мод. • ' + totalWeekly.toLocaleString('en-US') + ' шт./тиж (' + fmtMoney(totalWeeklyRev) + ')';

    container.innerHTML = '';
    for (let i = 0; i < activePhones.length; i++) {
      const phone = activePhones[i];
      const card = document.createElement('div');
      card.className = 'sale-card';

      const canvas = document.createElement('canvas');
      canvas.className = 'sale-thumb';
      card.appendChild(canvas);

      const scoreCls = phone.rating >= 7.5 ? 'score-high' : phone.rating >= 5.5 ? 'score-mid' : 'score-low';
      const storeStats = Engine.getStoresSummary ? Engine.getStoresSummary() : null;
      const unitMargin = phone.retailPrice - phone.unitCost + (storeStats ? storeStats.marginBonus : 0);
      const weeklyRev = phone.lastWeekUnits * phone.retailPrice;
      const dt = Engine.getDeviceType(phone.config.deviceType);
      const body = document.createElement('div');
      body.className = 'sale-body';
      body.innerHTML =
        '<div class="sale-top">' +
          '<strong title="' + phone.config.modelName + '">' + (dt ? dt.icon + ' ' : '') + phone.config.modelName + '</strong>' +
          '<span class="score-pill ' + scoreCls + '">' + phone.rating.toFixed(1) + '</span>' +
        '</div>' +
        '<div class="sale-metrics">' +
          '<span>' + phone.lastWeekUnits + ' шт/тиж (' + fmtMoney(weeklyRev) + ')</span>' +
          '<span>Маржа: ' + fmtMoney(unitMargin) + '/шт • Всього: ' + fmtMoney(phone.totalProfit) + '</span>' +
        '</div>' +
        '<div class="sale-controls">' +
          '<button class="btn btn-secondary btn-sm" data-act="price-down" data-id="' + phone.id + '">-$20</button>' +
          '<input type="number" class="sale-price-input" min="50" max="12000" step="1" data-act="price-input" data-id="' + phone.id + '" value="' + phone.retailPrice + '" title="Введіть точну ціну ($)">' +
          '<button class="btn btn-secondary btn-sm" data-act="price-up" data-id="' + phone.id + '">+$20</button>' +
          '<button class="btn btn-danger-outline btn-sm" data-act="stop" data-id="' + phone.id + '" title="Зняти з продажу">✕</button>' +
        '</div>';
      card.appendChild(body);
      container.appendChild(card);

      PhoneRenderer.drawPhone(canvas, phone.config, {
        singleView: true,
        width: 44,
        height: 62,
        brandColor: s.brandColor,
        companyName: s.companyName
      });
    }
  }

  // ---- RIGHT PANEL TABS ----
  function renderTabContent() {
    const s = Engine.getState();
    if (!s) return;
    const container = $('tab-content');

    if (activeTab === 'models') {
      renderModelsTab(container, s);
    } else if (activeTab === 'rnd') {
      renderRndTab(container, s);
    } else if (activeTab === 'stores') {
      renderStoresTab(container, s);
    } else if (activeTab === 'team') {
      renderTeamTab(container, s);
    } else if (activeTab === 'market') {
      renderMarketTab(container, s);
    }
  }

  function renderModelsTab(container, s) {
    if (s.phones.length === 0) {
      container.innerHTML =
        '<div class="empty-inline">Ви ще не випустили жодного смартфона.<br>Натисніть «+ Створити смартфон», щоб розпочати розробку.</div>';
      return;
    }

    const wrap = document.createElement('div');
    wrap.className = 'list-stack';

    for (let i = 0; i < s.phones.length; i++) {
      const p = s.phones[i];
      const seg = DATA.SEGMENTS.find(function (sg) { return sg.id === p.config.segmentId; });
      const scoreCls = p.rating >= 7.5 ? 'score-high' : p.rating >= 5.5 ? 'score-mid' : 'score-low';

      const order = DATA.COMPONENT_ORDER || ['screen', 'camera', 'battery', 'body', 'cpu'];
      const hwChips = order.map(function (cat) {
        const comp = Engine.getComponent(cat, p.config[cat + 'Id']);
        const icon = (DATA.CATEGORY_ICONS && DATA.CATEGORY_ICONS[cat]) || '';
        return '<span class="model-hw-chip">' + icon + ' ' + (comp ? comp.name : '') + '</span>';
      }).join('');
      const boxCfg = p.config.box || Engine.getDefaultBox(s.brandColor);
      const boxStyleObj = (DATA.BOX_STYLES || []).find(function (b) { return b.id === boxCfg.style; });
      const boxChip = '<span class="model-hw-chip">📦 ' + (boxStyleObj ? boxStyleObj.name : 'Коробка') + ' (' + ((boxCfg.extras || []).length) + ' компл.)</span>';

      const dt = Engine.getDeviceType(p.config.deviceType);
      const card = document.createElement('div');
      card.className = 'item-card';
      card.innerHTML =
        '<div class="item-head">' +
          '<div>' +
            '<h4>' + (dt ? dt.icon + ' ' : '') + p.config.modelName + ' ' + (p.active ? '<span class="badge badge-good">У продажу</span>' : '<span class="badge badge-warn">Архів</span>') + '</h4>' +
            '<span class="muted-text">' + (dt ? dt.name + ' • ' : '') + (seg ? seg.name : '') + ' • Реліз: ' + p.launchYear + ' Т' + p.launchWeek + ' • На ринку: ' + p.weeksOnMarket + ' тиж.</span>' +
          '</div>' +
          '<span class="score-pill ' + scoreCls + '">' + p.rating.toFixed(1) + '/10</span>' +
        '</div>' +
        '<div class="model-hw-strip">' + hwChips + boxChip + '</div>' +
        '<div class="item-meta">' +
          '<span>Ціна: <strong>' + fmtMoney(p.retailPrice) + '</strong></span>' +
          '<span>Собівартість: <strong>' + fmtMoney(p.unitCost) + '</strong></span>' +
          '<span>Маржа: <strong>' + fmtMoney(p.retailPrice - p.unitCost) + '/шт</strong></span>' +
          (p.active ? '<span>За тиждень: <strong>' + p.lastWeekUnits + ' шт.</strong></span>' : '') +
          '<span>Продано: <strong>' + p.totalUnits.toLocaleString('en-US') + ' шт.</strong></span>' +
          '<span>Виторг: <strong>' + fmtMoney(p.totalRevenue) + '</strong></span>' +
          '<span>Чистий прибуток: <strong>' + fmtMoney(p.totalProfit) + '</strong></span>' +
        '</div>';
      wrap.appendChild(card);
    }

    container.innerHTML = '';
    container.appendChild(wrap);
  }

  function renderRndTab(container, s) {
    container.innerHTML = '';
    const subNav = document.createElement('div');
    subNav.className = 'subtabs-row';

    const tabs = [
      { id: 'components', label: 'Комплектуючі' },
      { id: 'features', label: 'Функції' },
      { id: 'devices', label: 'Пристрої (8)' }
    ];
    tabs.forEach(function (t) {
      const btn = document.createElement('button');
      btn.className = 'chip-btn' + (activeRndSubtab === t.id ? ' active' : '');
      btn.textContent = t.label;
      btn.onclick = function () {
        activeRndSubtab = t.id;
        renderTabContent();
      };
      subNav.appendChild(btn);
    });
    container.appendChild(subNav);

    const list = document.createElement('div');
    list.className = 'list-stack';

    if (activeRndSubtab === 'components') {
      const cats = DATA.COMPONENT_ORDER || Object.keys(DATA.COMPONENTS);
      for (let c = 0; c < cats.length; c++) {
        const cat = cats[c];
        const items = Engine.getAllComponents(cat);
        const unlockedList = s.unlockedComponents[cat] || [];

        const headRow = document.createElement('div');
        headRow.className = 'section-head';
        headRow.style.marginTop = c === 0 ? '2px' : '8px';
        headRow.style.marginBottom = '2px';
        const icon = (DATA.CATEGORY_ICONS && DATA.CATEGORY_ICONS[cat]) || '';
        const title = document.createElement('h4');
        title.textContent = icon + ' ' + DATA.CATEGORY_LABELS[cat];
        const createBtn = document.createElement('button');
        createBtn.className = 'btn btn-secondary btn-sm';
        createBtn.textContent = '+ Створити власний';
        createBtn.onclick = function () {
          Audio.play('click');
          openCustomPartModal(cat, false);
        };
        headRow.appendChild(title);
        headRow.appendChild(createBtn);
        list.appendChild(headRow);

        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          const isUnlocked = unlockedList.indexOf(item.id) !== -1;
          const prevUnlocked = i === 0 || item.isCustom || unlockedList.indexOf(items[i - 1].id) !== -1;
          const card = document.createElement('div');
          card.className = 'item-card' + (isUnlocked ? ' unlocked' : '');

          card.innerHTML =
            '<div class="item-head">' +
              '<div>' +
                '<h4>' + item.name + (item.isCustom ? ' <span class="comp-badge-custom">Власний</span>' : '') + '</h4>' +
                '<span class="muted-text">' + item.desc + '</span>' +
              '</div>' +
              (isUnlocked ? '<span class="badge badge-good">Відкрито</span>' : '<span class="badge badge-warn">Рівень ' + item.tier + '</span>') +
            '</div>' +
            '<div class="item-meta">' +
              '<span>Якість: <strong>' + item.score + '</strong></span>' +
              '<span>Собівартість: <strong>' + fmtMoney(item.unitCost) + '</strong></span>' +
              (!isUnlocked ? '<span>Дослідження: <strong>' + item.rpCost + ' RP</strong> + <strong>' + fmtMoney(item.unlockCash) + '</strong></span>' : '') +
            '</div>';

          if (!isUnlocked) {
            const actRow = document.createElement('div');
            actRow.className = 'item-actions';
            const btn = document.createElement('button');
            btn.className = 'btn btn-primary btn-sm';
            const canAfford = s.rp >= item.rpCost && s.cash >= item.unlockCash && prevUnlocked;
            btn.disabled = !canAfford;
            btn.textContent = prevUnlocked ? 'Дослідити' : 'Спочатку відкрийте попередній рівень';
            btn.onclick = function () {
              const res = Engine.unlockComponent(cat, item.id);
              if (res.ok) Audio.play('unlock');
              else {
                Audio.play('error');
                showToast(res.error, 'error');
              }
            };
            actRow.appendChild(btn);
            card.appendChild(actRow);
          }

          list.appendChild(card);
        }
      }
    } else if (activeRndSubtab === 'features') {
      for (let i = 0; i < DATA.FEATURES.length; i++) {
        const feat = DATA.FEATURES[i];
        const isUnlocked = s.unlockedFeatures.indexOf(feat.id) !== -1;
        const card = document.createElement('div');
        card.className = 'item-card' + (isUnlocked ? ' unlocked' : '');

        card.innerHTML =
          '<div class="item-head">' +
            '<div>' +
              '<h4>' + feat.name + '</h4>' +
              '<span class="muted-text">' + feat.desc + '</span>' +
            '</div>' +
            (isUnlocked ? '<span class="badge badge-good">Відкрито</span>' : '') +
          '</div>' +
          '<div class="item-meta">' +
            '<span>Бонус: <strong>+' + feat.score + '</strong></span>' +
            '<span>У ціну шт.: <strong>+' + fmtMoney(feat.unitCost) + '</strong></span>' +
            (!isUnlocked ? '<span>Вартість: <strong>' + feat.rpCost + ' RP</strong> + <strong>' + fmtMoney(feat.unlockCash) + '</strong></span>' : '') +
          '</div>';

        if (!isUnlocked) {
          const actRow = document.createElement('div');
          actRow.className = 'item-actions';
          const btn = document.createElement('button');
          btn.className = 'btn btn-primary btn-sm';
          btn.disabled = !(s.rp >= feat.rpCost && s.cash >= feat.unlockCash);
          btn.textContent = 'Дослідити функцію';
          btn.onclick = function () {
            const res = Engine.unlockFeature(feat.id);
            if (res.ok) Audio.play('unlock');
            else {
              Audio.play('error');
              showToast(res.error, 'error');
            }
          };
          actRow.appendChild(btn);
          card.appendChild(actRow);
        }
        list.appendChild(card);
      }
    } else if (activeRndSubtab === 'devices') {
      const unlockedTypes = s.unlockedDeviceTypes || ['phone'];
      (DATA.DEVICE_TYPES || []).forEach(function (dt) {
        const isUnlocked = unlockedTypes.indexOf(dt.id) !== -1;
        const card = document.createElement('div');
        card.className = 'item-card' + (isUnlocked ? ' unlocked' : '');
        card.innerHTML =
          '<div class="item-head">' +
            '<div>' +
              '<h4>' + dt.icon + ' ' + dt.name + '</h4>' +
              '<span class="muted-text">' + dt.desc + '</span>' +
            '</div>' +
            (isUnlocked ? '<span class="badge badge-good">Відкрито</span>' : '') +
          '</div>' +
          '<div class="item-meta">' +
            '<span>Ціна ринку: <strong>×' + dt.priceMult + '</strong></span>' +
            '<span>Собівартість: <strong>×' + dt.unitCostMult + '</strong></span>' +
            (!isUnlocked ? '<span>Дослідження: <strong>' + dt.rpCost + ' RP</strong> + <strong>' + fmtMoney(dt.unlockCash) + '</strong></span>' : '') +
          '</div>';
        if (!isUnlocked) {
          const actRow = document.createElement('div');
          actRow.className = 'item-actions';
          const btn = document.createElement('button');
          btn.className = 'btn btn-primary btn-sm';
          btn.disabled = !(s.rp >= dt.rpCost && s.cash >= dt.unlockCash);
          btn.textContent = 'Відкрити напрямок';
          btn.onclick = function () {
            const res = Engine.unlockDeviceType(dt.id);
            if (res.ok) Audio.play('unlock');
            else {
              Audio.play('error');
              showToast(res.error, 'error');
            }
          };
          actRow.appendChild(btn);
          card.appendChild(actRow);
        }
        list.appendChild(card);
      });
    }

    container.appendChild(list);
  }

  function renderStoresTab(container, s) {
    container.innerHTML = '';

    // Storefront 2D showcase
    const previewCard = document.createElement('div');
    previewCard.className = 'chart-box storefront-card';
    const canvas = document.createElement('canvas');
    canvas.id = 'storefrontCanvas';
    canvas.className = 'storefront-canvas';
    previewCard.appendChild(canvas);
    container.appendChild(previewCard);

    const storeList = DATA.OFFICIAL_STORES || [];
    const opened = s.stores || [];
    const summary = Engine.getStoresSummary();

    const summaryBox = document.createElement('div');
    summaryBox.className = 'card-subtle';
    summaryBox.innerHTML =
      '<div class="summary-row"><span>Відкрито магазинів:</span><strong>' + summary.count + ' / ' + storeList.length + '</strong></div>' +
      '<div class="summary-row"><span>Бонус до продажів:</span><strong>+' + summary.salesBoostPct + '%</strong></div>' +
      '<div class="summary-row"><span>Пряма маржа (без посередників):</span><strong>+' + fmtMoney(summary.marginBonus) + '/шт</strong></div>' +
      '<div class="summary-row"><span>Нові фанати щотижня:</span><strong>+' + summary.weeklyFans + '/тиж</strong></div>' +
      '<div class="summary-row"><span>Утримання мережі:</span><strong>' + fmtMoney(summary.weeklyUpkeep) + '/тиж</strong></div>' +
      '<div class="hint-text" style="margin-top:4px;color:#16a34a">✓ Магазини та офіси зберігаються автоматично</div>';
    container.appendChild(summaryBox);

    const list = document.createElement('div');
    list.className = 'list-stack';

    storeList.forEach(function (def) {
      const entry = opened.find(function (st) { return st.id === def.id; });
      const isOpen = !!entry;
      const level = isOpen ? Math.max(1, Math.min(3, entry.level || 1)) : 1;
      const bonusScale = level >= 3 ? 1.95 : level === 2 ? 1.45 : 1;
      const upkeepScale = level >= 3 ? 1.75 : level === 2 ? 1.35 : 1;

      const curSales = Math.round(def.salesBoostPct * bonusScale);
      const curMargin = Math.round(def.marginBonus * bonusScale);
      const curFans = Math.round(def.weeklyFans * bonusScale);
      const curUpkeep = Math.round(def.weeklyUpkeep * upkeepScale);

      const card = document.createElement('div');
      card.className = 'item-card' + (isOpen ? ' unlocked' : '');

      let badgeHtml = '';
      if (isOpen) {
        badgeHtml = '<span class="badge badge-good">Рівень ' + level + '/3</span>';
      } else if (s.reputation < def.minRep) {
        badgeHtml = '<span class="badge badge-warn">Потрібна реп. ' + def.minRep + '</span>';
      } else {
        badgeHtml = '<span class="badge badge-good">Доступно</span>';
      }

      card.innerHTML =
        '<div class="item-head">' +
          '<div>' +
            '<h4>' + def.icon + ' ' + def.name + '</h4>' +
            '<span class="muted-text">' + def.desc + '</span>' +
          '</div>' +
          badgeHtml +
        '</div>' +
        '<div class="item-meta">' +
          '<span>Продажі: <strong>+' + curSales + '%</strong></span>' +
          '<span>Маржа: <strong>+' + fmtMoney(curMargin) + '/шт</strong></span>' +
          '<span>Фанати: <strong>+' + curFans + '/тиж</strong></span>' +
          '<span>Оренда: <strong>' + fmtMoney(curUpkeep) + '/тиж</strong></span>' +
          (!isOpen ? '<span>Репутація: <strong>+' + def.repBonus + '</strong></span>' : '') +
        '</div>';

      const actRow = document.createElement('div');
      actRow.className = 'item-actions';

      if (!isOpen) {
        const openBtn = document.createElement('button');
        openBtn.className = 'btn btn-primary btn-sm';
        openBtn.disabled = s.reputation < def.minRep || s.cash < def.openCost;
        openBtn.textContent = 'Відкрити (' + fmtMoney(def.openCost) + ')';
        openBtn.onclick = function () {
          const res = Engine.openStore(def.id);
          if (res.ok) Audio.play('unlock');
          else {
            Audio.play('error');
            showToast(res.error, 'error');
          }
        };
        actRow.appendChild(openBtn);
      } else {
        if (level < 3) {
          const upCost = Engine.getStoreUpgradeCost(def, level);
          const upBtn = document.createElement('button');
          upBtn.className = 'btn btn-primary btn-sm';
          upBtn.disabled = !upCost || s.cash < upCost;
          upBtn.textContent = 'Покращити до рів. ' + (level + 1) + ' (' + fmtMoney(upCost) + ')';
          upBtn.onclick = function () {
            const res = Engine.upgradeStore(def.id);
            if (res.ok) Audio.play('unlock');
            else {
              Audio.play('error');
              showToast(res.error, 'error');
            }
          };
          actRow.appendChild(upBtn);
        } else {
          const maxSpan = document.createElement('span');
          maxSpan.className = 'badge badge-good';
          maxSpan.textContent = 'Макс. рівень';
          actRow.appendChild(maxSpan);
        }

        const refund = Math.round(def.openCost * 0.3);
        const closeBtn = document.createElement('button');
        closeBtn.className = 'btn btn-danger-outline btn-sm';
        closeBtn.textContent = 'Закрити (+' + fmtMoney(refund) + ')';
        closeBtn.onclick = function () {
          Audio.play('click');
          Engine.closeStore(def.id);
        };
        actRow.appendChild(closeBtn);
      }

      card.appendChild(actRow);
      list.appendChild(card);
    });

    container.appendChild(list);

    const drawFn = function () {
      if (StoreRenderer && canvas) {
        StoreRenderer.drawStorefront(canvas, s);
      }
    };
    drawFn();
    requestAnimationFrame(drawFn);
  }

  function renderTeamTab(container, s) {
    const office = DATA.OFFICE_TIERS[s.officeTier] || DATA.OFFICE_TIERS[0];
    const exp = Engine.getWeeklyExpenses();
    const maxStaff = Engine.getMaxStaff ? Engine.getMaxStaff() : office.maxStaff;

    container.innerHTML = '';

    const summary = document.createElement('div');
    summary.className = 'card-subtle';
    summary.innerHTML =
      '<div class="summary-row"><span>Головний офіс:</span><strong>' + office.name + ' • ' + (s.hqCountry || 'Україна') + ' (' + (1 + s.employees.length) + '/' + maxStaff + ' місць)</strong></div>' +
      '<div class="summary-row"><span>Офіси у світі:</span><strong>' + (1 + (s.worldOffices ? s.worldOffices.length : 0)) + ' лок. (оренда філій ' + fmtMoney(exp.worldOffices || 0) + '/тиж)</strong></div>' +
      '<div class="summary-row"><span>Оренда головного офісу:</span><strong>' + fmtMoney(exp.rent) + '/тиж</strong></div>' +
      '<div class="summary-row"><span>Зарплати команди:</span><strong>' + fmtMoney(exp.salaries) + '/тиж</strong></div>';
    container.appendChild(summary);

    const hCurr = document.createElement('h4');
    hCurr.textContent = 'Ваша команда (' + s.employees.length + ')';
    container.appendChild(hCurr);

    const empList = document.createElement('div');
    empList.className = 'list-stack';

    if (s.employees.length === 0) {
      empList.innerHTML = '<div class="muted-text">Поки що ви працюєте самотужки. Найміть першого спеціаліста нижче!</div>';
    } else {
      for (let i = 0; i < s.employees.length; i++) {
        const emp = s.employees[i];
        const roleMeta = DATA.EMPLOYEE_ROLES[emp.role];
        const card = document.createElement('div');
        card.className = 'item-card';
        card.innerHTML =
          '<div class="item-head">' +
            '<div>' +
              '<h4>' + emp.name + '</h4>' +
              '<span class="muted-text">' + (roleMeta ? roleMeta.label : emp.role) + ' • Зарплата: ' + fmtMoney(emp.salary) + '/тиж</span>' +
            '</div>' +
            '<button class="btn btn-danger-outline btn-sm" data-fire="' + emp.id + '">Звільнити</button>' +
          '</div>' +
          '<div class="item-meta">' +
            '<span>Дизайн: <strong>' + emp.stats.design + '</strong></span>' +
            '<span>Інженерія: <strong>' + emp.stats.tech + '</strong></span>' +
            '<span>Маркетинг: <strong>' + emp.stats.marketing + '</strong></span>' +
            '<span>R&D: <strong>' + emp.stats.research + '</strong></span>' +
          '</div>';
        card.querySelector('[data-fire]').onclick = function () {
          Engine.fireEmployee(emp.id);
        };
        empList.appendChild(card);
      }
    }
    container.appendChild(empList);

    const candHeader = document.createElement('div');
    candHeader.className = 'section-head';
    candHeader.style.marginTop = '6px';
    candHeader.innerHTML = '<h4>Кандидати на найм</h4>';
    const refBtn = document.createElement('button');
    refBtn.className = 'btn btn-secondary btn-sm';
    refBtn.textContent = 'Оновити ($500)';
    refBtn.onclick = function () {
      const res = Engine.refreshCandidates();
      if (!res.ok) showToast(res.error, 'error');
      else Audio.play('click');
    };
    candHeader.appendChild(refBtn);
    container.appendChild(candHeader);

    const candList = document.createElement('div');
    candList.className = 'list-stack';
    const hasSpace = 1 + s.employees.length < maxStaff;

    for (let i = 0; i < s.candidates.length; i++) {
      const c = s.candidates[i];
      const roleMeta = DATA.EMPLOYEE_ROLES[c.role];
      const card = document.createElement('div');
      card.className = 'item-card';
      card.innerHTML =
        '<div class="item-head">' +
          '<div>' +
            '<h4>' + c.name + ' <span class="badge badge-good">' + (roleMeta ? roleMeta.label : c.role) + '</span></h4>' +
            '<span class="muted-text">' + (roleMeta ? roleMeta.desc : '') + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="item-meta">' +
          '<span>Дизайн: <strong>' + c.stats.design + '</strong></span>' +
          '<span>Тех: <strong>' + c.stats.tech + '</strong></span>' +
          '<span>Марк.: <strong>' + c.stats.marketing + '</strong></span>' +
          '<span>R&D: <strong>' + c.stats.research + '</strong></span>' +
        '</div>' +
        '<div class="item-actions">' +
          '<span class="muted-text">Найм: <strong>' + fmtMoney(c.hireCost) + '</strong> • Зарплата: <strong>' + fmtMoney(c.salary) + '/тиж</strong></span>' +
          '<button class="btn btn-primary btn-sm" ' + (!hasSpace || s.cash < c.hireCost ? 'disabled' : '') + '>Найняти</button>' +
        '</div>';
      card.querySelector('button').onclick = function () {
        const res = Engine.hireEmployee(c.id);
        if (res.ok) Audio.play('coin');
        else showToast(res.error, 'error');
      };
      candList.appendChild(card);
    }
    container.appendChild(candList);
  }

  function renderMarketTab(container, s) {
    container.innerHTML = '';

    const wStats = Engine.getWeeklyStats();
    const kpiGrid = document.createElement('div');
    kpiGrid.className = 'market-kpi-grid';
    kpiGrid.innerHTML =
      '<div class="market-kpi-card"><span class="muted-text">Усього продано</span><strong>' + wStats.totalPhonesSold.toLocaleString('en-US') + ' шт.</strong></div>' +
      '<div class="market-kpi-card"><span class="muted-text">Загальний виторг</span><strong>' + fmtMoney(wStats.totalRevenueAllTime) + '</strong></div>' +
      '<div class="market-kpi-card"><span class="muted-text">Тижневий дохід</span><strong>' + fmtMoney(wStats.revenue) + '</strong></div>' +
      '<div class="market-kpi-card"><span class="muted-text">Тижневі витрати</span><strong>' + fmtMoney(wStats.expenses.total) + '</strong></div>';
    container.appendChild(kpiGrid);

    // Finance chart box
    const finBox = document.createElement('div');
    finBox.className = 'chart-box';
    finBox.innerHTML = '<h4>Фінанси та прибуток</h4><canvas id="financeChartCanvas" class="chart-canvas"></canvas>';
    container.appendChild(finBox);

    // Market share chart box
    const shareBox = document.createElement('div');
    shareBox.className = 'chart-box';
    shareBox.innerHTML = '<h4>Частка ринку виробників</h4><canvas id="marketShareCanvas" class="chart-canvas"></canvas>';
    container.appendChild(shareBox);

    // Competitors summary
    const compBox = document.createElement('div');
    compBox.className = 'card-subtle';
    compBox.innerHTML = '<h4>Останні моделі конкурентів</h4>';
    const compList = document.createElement('div');
    compList.className = 'list-stack';
    compList.style.marginTop = '6px';
    s.competitors.forEach(function (c) {
      const row = document.createElement('div');
      row.className = 'summary-row';
      row.innerHTML = '<span>' + c.name + '</span><strong>' + c.lastModel + '</strong>';
      compList.appendChild(row);
    });
    compBox.appendChild(compList);
    container.appendChild(compBox);

    // News feed
    const newsHead = document.createElement('div');
    newsHead.className = 'section-head';
    newsHead.innerHTML = '<h4>Новини індустрії</h4>';
    const openNewsBtn = document.createElement('button');
    openNewsBtn.type = 'button';
    openNewsBtn.className = 'btn btn-secondary btn-sm';
    openNewsBtn.textContent = 'Усі новини →';
    openNewsBtn.onclick = function () {
      Audio.play('click');
      openNewsModal();
    };
    newsHead.appendChild(openNewsBtn);
    container.appendChild(newsHead);

    const newsList = document.createElement('div');
    newsList.className = 'news-list';
    for (let i = 0; i < Math.min(8, s.news.length); i++) {
      const item = normalizeNewsItem(s.news[i], s);
      const n = document.createElement('div');
      n.className = 'news-item';
      n.textContent = '[' + item.year + ' Т' + item.week + '] ' + item.headline;
      newsList.appendChild(n);
    }
    container.appendChild(newsList);

    ChartRenderer.drawFinanceChart($('financeChartCanvas'), s.history);
    ChartRenderer.drawMarketShareChart($('marketShareCanvas'), Engine.getMarketShares());
  }

  // ---- PHONE CREATOR MODAL ----
  function openCreatorModal() {
    const s = Engine.getState();
    if (!s) return;
    if (s.activeProject) {
      showToast('Зараз уже триває розробка іншої моделі.', 'warn');
      return;
    }
    draft = buildDefaultDraft();
    creatorPreviewMode = 'phone';
    $('btn-prev-phone').classList.add('active');
    $('btn-prev-box').classList.remove('active');
    applySegmentPreset(DATA.SEGMENTS[0]);
    renderCreatorForm();
    openModal('modal-creator');
    requestAnimationFrame(updateCreatorPreview);
  }

  function pickCategoryComponent(s, cat, mode) {
    const unlocked = s.unlockedComponents[cat] || [];
    const available = DATA.COMPONENTS[cat].filter(function (item) {
      return unlocked.indexOf(item.id) !== -1;
    });
    if (available.length === 0) return DATA.COMPONENTS[cat][0].id;
    if (mode === 'low') return available[0].id;
    if (mode === 'high') return available[available.length - 1].id;
    return available[Math.floor((available.length - 1) / 2)].id;
  }

  function applySegmentPreset(seg) {
    const s = Engine.getState();
    draft.segmentId = seg.id;
    draft.cameraLayout = seg.recommendedLayout || 'dual';
    const curDevType = Engine.getDeviceType(draft.deviceType);
    const priceMultType = curDevType.priceMult || 1;
    draft.retailPrice = Math.round(((seg.idealPriceMin + seg.idealPriceMax) / 2 * priceMultType) / 10) * 10;

    if (seg.id === 'budget') {
      draft.bodyId = pickCategoryComponent(s, 'body', 'low');
      draft.screenId = pickCategoryComponent(s, 'screen', 'low');
      draft.cpuId = pickCategoryComponent(s, 'cpu', 'low');
      draft.cameraId = pickCategoryComponent(s, 'camera', 'low');
      draft.batteryId = pickCategoryComponent(s, 'battery', 'mid');
    } else if (seg.id === 'flagship') {
      draft.bodyId = pickCategoryComponent(s, 'body', 'high');
      draft.screenId = pickCategoryComponent(s, 'screen', 'high');
      draft.cpuId = pickCategoryComponent(s, 'cpu', 'high');
      draft.cameraId = pickCategoryComponent(s, 'camera', 'high');
      draft.batteryId = pickCategoryComponent(s, 'battery', 'high');
    } else if (seg.id === 'gaming') {
      draft.bodyId = pickCategoryComponent(s, 'body', 'mid');
      draft.screenId = pickCategoryComponent(s, 'screen', 'high');
      draft.cpuId = pickCategoryComponent(s, 'cpu', 'high');
      draft.cameraId = pickCategoryComponent(s, 'camera', 'low');
      draft.batteryId = pickCategoryComponent(s, 'battery', 'high');
    } else if (seg.id === 'camera') {
      draft.bodyId = pickCategoryComponent(s, 'body', 'high');
      draft.screenId = pickCategoryComponent(s, 'screen', 'high');
      draft.cpuId = pickCategoryComponent(s, 'cpu', 'mid');
      draft.cameraId = pickCategoryComponent(s, 'camera', 'high');
      draft.batteryId = pickCategoryComponent(s, 'battery', 'mid');
    } else {
      draft.bodyId = pickCategoryComponent(s, 'body', 'mid');
      draft.screenId = pickCategoryComponent(s, 'screen', 'mid');
      draft.cpuId = pickCategoryComponent(s, 'cpu', 'mid');
      draft.cameraId = pickCategoryComponent(s, 'camera', 'mid');
      draft.batteryId = pickCategoryComponent(s, 'battery', 'mid');
    }

    $('cr-price-slider').value = Math.min(2000, draft.retailPrice);
    $('cr-price-input').value = draft.retailPrice;
  }

  function renderCreatorForm() {
    const s = Engine.getState();
    $('cr-model-name').value = draft.modelName;

    // Device types
    const dtContainer = $('cr-device-types');
    const unlockedTypes = s.unlockedDeviceTypes || ['phone'];
    if (dtContainer) {
      dtContainer.innerHTML = '';
      (DATA.DEVICE_TYPES || []).forEach(function (dt) {
        const isUnlocked = unlockedTypes.indexOf(dt.id) !== -1;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'select-pill device-type-pill' + (draft.deviceType === dt.id ? ' active' : '') + (!isUnlocked ? ' locked' : '');
        btn.textContent = dt.icon + ' ' + dt.name + (!isUnlocked ? ' 🔒' : '');
        btn.title = isUnlocked ? dt.desc : ('Потрібно ' + dt.rpCost + ' RP і ' + fmtMoney(dt.unlockCash) + ' — натисніть, щоб відкрити');
        btn.onclick = function () {
          if (!isUnlocked) {
            const res = Engine.unlockDeviceType(dt.id);
            if (!res.ok) {
              Audio.play('error');
              showToast(dt.name + ': потрібно ' + dt.rpCost + ' RP і ' + fmtMoney(dt.unlockCash), 'warn');
              return;
            }
            Audio.play('unlock');
          } else {
            Audio.play('click');
          }
          draft.deviceType = dt.id;
          draft.modelName = generateRandomModelName(s.companyName, dt.id);
          const curSeg = DATA.SEGMENTS.find(function (sg) { return sg.id === draft.segmentId; }) || DATA.SEGMENTS[0];
          draft.retailPrice = Math.round(((curSeg.idealPriceMin + curSeg.idealPriceMax) / 2 * (dt.priceMult || 1)) / 10) * 10;
          renderCreatorForm();
          updateCreatorPreview();
        };
        dtContainer.appendChild(btn);
      });
    }

    const activeDevType = Engine.getDeviceType(draft.deviceType);
    if ($('cr-camera-layout-group')) {
      $('cr-camera-layout-group').classList.toggle('hidden', !activeDevType.hasCameraLayout);
    }

    // Segments
    const segContainer = $('cr-segments');
    segContainer.innerHTML = '';
    DATA.SEGMENTS.forEach(function (seg) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'select-pill' + (draft.segmentId === seg.id ? ' active' : '');
      btn.textContent = seg.name;
      btn.onclick = function () {
        Audio.play('click');
        applySegmentPreset(seg);
        renderCreatorForm();
        updateCreatorPreview();
      };
      segContainer.appendChild(btn);
    });
    const curSeg = DATA.SEGMENTS.find(function (sg) { return sg.id === draft.segmentId; }) || DATA.SEGMENTS[0];
    const effMin = Math.round((curSeg.idealPriceMin * (activeDevType.priceMult || 1)) / 10) * 10;
    const effMax = Math.round((curSeg.idealPriceMax * (activeDevType.priceMult || 1)) / 10) * 10;
    const sliderMax = Math.max(2000, Math.round((effMax * 2.2) / 100) * 100);
    $('cr-price-slider').max = sliderMax;
    if ($('cr-slider-max-label')) {
      $('cr-slider-max-label').textContent = '$' + sliderMax + '+';
    }
    $('cr-segment-hint').textContent = curSeg.desc + (curSeg.priorityLabel ? ' • ' + curSeg.priorityLabel : '');
    $('cr-ideal-range').textContent = 'Оптимум: $' + effMin + '–$' + effMax;

    // Colors
    const colorContainer = $('cr-colors');
    colorContainer.innerHTML = '';
    DATA.BODY_COLORS.forEach(function (c) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-btn' + (draft.bodyColor === c.id ? ' active' : '');
      btn.style.background = c.hex;
      btn.title = c.name;
      btn.onclick = function () {
        Audio.play('click');
        draft.bodyColor = c.id;
        draft.customBodyHex = c.hex;
        draft.customBodyGradient = false;
        renderCreatorForm();
        updateCreatorPreview();
      };
      colorContainer.appendChild(btn);
    });
    if ($('cr-custom-color')) {
      $('cr-custom-color').value = draft.customBodyHex || '#2563eb';
      $('cr-use-gradient').checked = !!draft.customBodyGradient;
      $('cr-custom-color2').value = draft.customBodyHex2 || '#7c3aed';
      $('cr-custom-color2').classList.toggle('hidden', !draft.customBodyGradient);
    }

    // Camera Layouts
    const camContainer = $('cr-camera-layouts');
    camContainer.innerHTML = '';
    DATA.CAMERA_LAYOUTS.forEach(function (cl) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'select-pill' + (draft.cameraLayout === cl.id ? ' active' : '');
      btn.textContent = cl.name;
      btn.onclick = function () {
        draft.cameraLayout = cl.id;
        renderCreatorForm();
        updateCreatorPreview();
      };
      camContainer.appendChild(btn);
    });

    // Component cards (Дисплей, Камера, Батарея, Корпус, Процесор)
    const compSection = $('cr-components');
    compSection.innerHTML = '';
    const cats = DATA.COMPONENT_ORDER || ['screen', 'camera', 'battery', 'body', 'cpu'];
    const prioKeys = curSeg.keyStats || [];

    cats.forEach(function (cat) {
      const group = document.createElement('div');
      group.className = 'comp-group';

      const isPriority = prioKeys.indexOf(cat) !== -1;
      const icon = (DATA.CATEGORY_ICONS && DATA.CATEGORY_ICONS[cat]) || '';
      const head = document.createElement('div');
      head.className = 'comp-group-head';
      head.innerHTML =
        '<span class="comp-group-title">' + icon + ' ' + DATA.CATEGORY_LABELS[cat] + '</span>' +
        '<div style="display:flex;align-items:center;gap:6px;">' +
          (isPriority ? '<span class="comp-priority-tag">★ Важливо для категорії</span>' : '') +
          '<button type="button" class="btn btn-secondary btn-sm" data-create-cat="' + cat + '">+ Створити</button>' +
        '</div>';
      head.querySelector('[data-create-cat]').addEventListener('click', function () {
        Audio.play('click');
        openCustomPartModal(cat, true);
      });
      group.appendChild(head);

      const grid = document.createElement('div');
      grid.className = 'comp-cards-grid';
      const unlocked = s.unlockedComponents[cat] || [];
      const key = cat + 'Id';
      const items = Engine.getAllComponents(cat);

      items.forEach(function (item, idx) {
        const isUnlocked = unlocked.indexOf(item.id) !== -1;
        const prevUnlocked = idx === 0 || item.isCustom || unlocked.indexOf(items[idx - 1].id) !== -1;
        const isSelected = draft[key] === item.id;

        const card = document.createElement('div');
        card.className = 'comp-card' + (isSelected ? ' active' : '') + (!isUnlocked ? ' locked' : '');
        card.title = item.desc;

        const rightTop = isSelected
          ? '<span>✓ Обрано</span>'
          : (isUnlocked ? '<span class="comp-select-hint">Обрати</span>' : '<span>🔒</span>');

        card.innerHTML =
          '<div class="comp-card-top">' +
            '<span class="comp-card-tier">' + (item.isCustom ? '<span class="comp-badge-custom">Власний</span>' : ('Рівень ' + item.tier)) + '</span>' +
            rightTop +
          '</div>' +
          '<div class="comp-card-name">' + item.name + '</div>' +
          '<div class="comp-card-bar"><div class="comp-card-bar-fill" style="width:' + item.score + '%"></div></div>' +
          '<div class="comp-card-meta">' +
            '<span>Якість: <strong>' + item.score + '</strong></span>' +
            '<span>' + (isUnlocked ? '<strong>$' + item.unitCost + '</strong>/шт' : item.rpCost + ' RP • $' + item.unlockCash.toLocaleString('en-US')) + '</span>' +
          '</div>';

        if (isUnlocked) {
          card.addEventListener('click', function () {
            Audio.play('click');
            draft[key] = item.id;
            renderCreatorForm();
            updateCreatorPreview();
          });
        } else if (prevUnlocked && s.rp >= item.rpCost && s.cash >= item.unlockCash) {
          const unlockBtn = document.createElement('button');
          unlockBtn.type = 'button';
          unlockBtn.className = 'btn btn-primary btn-sm comp-unlock-btn';
          unlockBtn.textContent = 'Дослідити';
          unlockBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            const res = Engine.unlockComponent(cat, item.id);
            if (res.ok) {
              Audio.play('unlock');
              draft[key] = item.id;
              renderCreatorForm();
              updateCreatorPreview();
            } else {
              Audio.play('error');
              showToast(res.error, 'error');
            }
          });
          card.appendChild(unlockBtn);
        }

        grid.appendChild(card);
      });

      const createCard = document.createElement('button');
      createCard.type = 'button';
      createCard.className = 'comp-card-create';
      createCard.innerHTML = '<strong>+ Створити свій</strong><span>Налаштувати ' + DATA.CATEGORY_LABELS[cat].toLowerCase() + '</span>';
      createCard.addEventListener('click', function () {
        Audio.play('click');
        openCustomPartModal(cat, true);
      });
      grid.appendChild(createCard);

      group.appendChild(grid);
      compSection.appendChild(group);
    });

    // Features chips
    const featContainer = $('cr-features');
    featContainer.innerHTML = '';
    DATA.FEATURES.forEach(function (feat) {
      if (s.unlockedFeatures.indexOf(feat.id) === -1) return;
      const active = draft.featureIds.indexOf(feat.id) !== -1;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'select-pill' + (active ? ' active' : '');
      btn.textContent = feat.name + ' (+$' + feat.unitCost + ')';
      btn.onclick = function () {
        const idx = draft.featureIds.indexOf(feat.id);
        if (idx === -1) draft.featureIds.push(feat.id);
        else draft.featureIds.splice(idx, 1);
        renderCreatorForm();
        updateCreatorPreview();
      };
      featContainer.appendChild(btn);
    });

    // Marketing select
    const mktSel = $('cr-marketing');
    mktSel.innerHTML = '';
    DATA.MARKETING_CAMPAIGNS.forEach(function (m) {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.name + (m.cost > 0 ? ' ($' + m.cost.toLocaleString('en-US') + ')' : ' (Безкоштовно)');
      if (draft.marketingId === m.id) opt.selected = true;
      mktSel.appendChild(opt);
    });
    const curMkt = DATA.MARKETING_CAMPAIGNS.find(function (m) { return m.id === draft.marketingId; }) || DATA.MARKETING_CAMPAIGNS[0];
    $('cr-marketing-hint').textContent = curMkt.desc;

    $('cr-price-slider').value = Math.min(2000, draft.retailPrice);
    if (document.activeElement !== $('cr-price-input')) {
      $('cr-price-input').value = draft.retailPrice;
    }

    // Box summary
    const boxCfg = draft.box || Engine.getDefaultBox(s.brandColor);
    const boxStyleObj = (DATA.BOX_STYLES || []).find(function (b) { return b.id === boxCfg.style; });
    const boxEcon = Engine.calcBoxEconomics(boxCfg, draft.segmentId);
    $('cr-box-summary').textContent =
      (boxStyleObj ? boxStyleObj.name : 'Коробка') + ' • ' + (boxCfg.extras || []).length + ' компл. (+$' + boxEcon.unitCost + '/шт)';

    $('cr-error-msg').textContent = '';
  }

  function updateCreatorPreview() {
    if (!draft) return;
    const s = Engine.getState();
    draft.modelName = $('cr-model-name').value.trim() || 'Nova One';
    draft.marketingId = $('cr-marketing').value;

    const curMkt = DATA.MARKETING_CAMPAIGNS.find(function (m) { return m.id === draft.marketingId; }) || DATA.MARKETING_CAMPAIGNS[0];
    $('cr-marketing-hint').textContent = curMkt.desc;

    const prev = Engine.estimateProjectPreview(draft);
    const econ = prev.econ;
    const margin = prev.margin;
    const marginPct = draft.retailPrice > 0 ? Math.round((margin / draft.retailPrice) * 100) : 0;
    const sliderMax = parseInt($('cr-price-slider').max, 10) || 2000;

    $('cr-price-slider').value = Math.min(sliderMax, Math.max(50, draft.retailPrice));
    if (document.activeElement !== $('cr-price-input')) {
      $('cr-price-input').value = draft.retailPrice;
    }

    $('cr-unit-cost').textContent = fmtMoney(econ.unitCost);
    $('cr-dev-cost').textContent = fmtMoney(econ.devCost);
    $('cr-dev-weeks').textContent = econ.estWeeks + ' тиж.';
    $('cr-margin').textContent = fmtMoney(margin) + ' (' + marginPct + '%)';
    $('cr-margin').style.color = margin > 0 ? '#16a34a' : '#dc2626';
    $('cr-breakeven').textContent = prev.breakEvenUnits ? prev.breakEvenUnits.toLocaleString('en-US') + ' шт.' : 'Неможлива';
    $('cr-hw-score').textContent = prev.hardwareScore + ' / 100 (потрібно ~' + prev.segmentExpected + ')';
    $('cr-est-rating').textContent = prev.estRatingMin.toFixed(1) + '–' + prev.estRatingMax.toFixed(1) + ' / 10';
    $('cr-est-sales').textContent = prev.estFirstWeekUnitsMin + '–' + prev.estFirstWeekUnitsMax + ' шт.';

    const keys = prev.keyStats || [];
    function specCell(key, label, val) {
      const isPrio = keys.indexOf(key) !== -1;
      return '<div class="spec-mini-item' + (isPrio ? ' priority' : '') + '"><span>' + (isPrio ? '★ ' : '') + label + '</span><strong>' + val + '</strong></div>';
    }
    $('cr-specs-grid').innerHTML =
      specCell('cpu', 'ЦП', prev.stats.cpu) +
      specCell('screen', 'Екран', prev.stats.screen) +
      specCell('camera', 'Камера', prev.stats.camera) +
      specCell('battery', 'Батарея', prev.stats.battery) +
      specCell('body', 'Корпус', prev.stats.body) +
      specCell('features', 'Функції', prev.stats.features);

    const badge = $('cr-price-badge');
    if (margin <= 0) {
      badge.textContent = 'Збиткова ціна!';
      badge.className = 'badge badge-bad';
    } else if (draft.retailPrice <= prev.effMin) {
      badge.textContent = 'Дуже вигідна';
      badge.className = 'badge badge-good';
    } else if (draft.retailPrice <= prev.effMax) {
      badge.textContent = 'Оптимальна';
      badge.className = 'badge badge-good';
    } else if (draft.retailPrice <= prev.effMax * 1.25) {
      badge.textContent = 'Трохи завищена';
      badge.className = 'badge badge-warn';
    } else {
      badge.textContent = 'Надто дорога';
      badge.className = 'badge badge-bad';
    }

    if (creatorPreviewMode === 'box' && BoxRenderer) {
      BoxRenderer.drawBox($('phonePreviewCanvas'), draft, {
        brandColor: s.brandColor,
        companyName: s.companyName,
        logo: s.logo
      });
    } else {
      PhoneRenderer.drawPhone($('phonePreviewCanvas'), draft, {
        brandColor: s.brandColor,
        companyName: s.companyName,
        logo: s.logo
      });
    }
  }

  // ---- RELEASE MODAL ----
  function renderReleasePreview() {
    if (!lastReleasePayload) return;
    const s = Engine.getState();
    const cfg = lastReleasePayload.project.config;
    if (releasePreviewMode === 'box' && BoxRenderer) {
      BoxRenderer.drawBox($('releasePhoneCanvas'), cfg, {
        brandColor: s.brandColor,
        companyName: s.companyName,
        logo: s.logo
      });
    } else {
      PhoneRenderer.drawPhone($('releasePhoneCanvas'), cfg, {
        brandColor: s.brandColor,
        companyName: s.companyName,
        logo: s.logo
      });
    }
  }

  function showReleaseModal(payload) {
    if (!payload) return;
    lastReleasePayload = payload;
    releasePreviewMode = 'phone';
    $('btn-rel-phone').classList.add('active');
    $('btn-rel-box').classList.remove('active');
    const s = Engine.getState();
    const cfg = payload.project.config;
    const evalRes = payload.evaluation;
    const mkt = DATA.MARKETING_CAMPAIGNS.find(function (m) { return m.id === cfg.marketingId; });
    const boxEcon = Engine.calcBoxEconomics(cfg.box, cfg.segmentId);

    $('rel-title').textContent = 'Прем’єра: ' + cfg.modelName;
    $('rel-subtitle').textContent = 'Критики протестували ваш новий смартфон';
    $('rel-score-badge').textContent = evalRes.score.toFixed(1);
    $('rel-hype-text').textContent = 'Стартовий ажіотаж: +' + Math.round((mkt ? mkt.hype : 0) + evalRes.score * 4 + boxEcon.hypeBonus) + '%';

    const list = $('rel-critics-list');
    list.innerHTML = '';
    evalRes.reviews.forEach(function (r) {
      const scoreCls = r.score >= 7.5 ? 'score-high' : r.score >= 5.5 ? 'score-mid' : 'score-low';
      const card = document.createElement('div');
      card.className = 'critic-card';
      card.innerHTML =
        '<div class="critic-head">' +
          '<strong>' + r.critic + '</strong>' +
          '<span class="score-pill ' + scoreCls + '">' + r.score.toFixed(1) + '</span>' +
        '</div>' +
        '<p class="critic-quote">«' + r.quote + '»</p>';
      list.appendChild(card);
    });

    openModal('modal-release');
    Audio.play('launch');
    requestAnimationFrame(renderReleasePreview);
  }

  // ---- EVENT MODAL ----
  function showEventModal(ev) {
    if (!ev) return;
    $('ev-title').textContent = ev.title;
    $('ev-desc').textContent = ev.desc;
    const choicesBox = $('ev-choices');
    choicesBox.innerHTML = '';
    ev.choices.forEach(function (ch, idx) {
      const btn = document.createElement('button');
      btn.className = 'event-choice-btn';
      btn.innerHTML = '<strong>' + ch.label + '</strong><span class="muted-text">' + ch.hint + '</span>';
      btn.onclick = function () {
        Audio.play('click');
        closeModal('modal-event');
        Engine.resolveEvent(idx);
      };
      choicesBox.appendChild(btn);
    });
    Audio.play('event');
    openModal('modal-event');
  }

  // ---- BANK MODAL ----
  function renderBankModal() {
    const s = Engine.getState();
    if (!s) return;
    $('bank-debt').textContent = fmtMoney(s.debt);
    $('bank-interest').textContent = fmtMoney(Math.round(s.debt * 0.03)) + '/тиж';
    $('btn-repay-10k').disabled = s.debt <= 0 || s.cash < Math.min(s.debt, 10000);
    $('btn-repay-all').disabled = s.debt <= 0 || s.cash < s.debt;
  }

  // ---- BOX DESIGNER MODAL ----
  function openBoxModal() {
    if (!draft) return;
    const s = Engine.getState();
    boxDraft = JSON.parse(JSON.stringify(draft.box || Engine.getDefaultBox(s ? s.brandColor : '#2563eb')));
    $('box-name').value = boxDraft.name || 'Класична';
    $('box-custom-color').value = boxDraft.color || '#f8fafc';
    $('box-accent-color').value = boxDraft.accentColor || (s ? s.brandColor : '#2563eb');
    renderBoxModalControls();
    openModal('modal-box');
    requestAnimationFrame(updateBoxModalPreview);
  }

  function renderBoxModalControls() {
    if (!boxDraft) return;
    const saved = Engine.getCustomBoxes ? Engine.getCustomBoxes() : [];
    const savedRow = $('box-saved-row');
    const savedList = $('box-saved-list');
    if (saved.length > 0) {
      savedRow.classList.remove('hidden');
      savedList.innerHTML = '';
      saved.forEach(function (tpl) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'select-pill';
        btn.textContent = '📦 ' + tpl.name;
        btn.onclick = function () {
          Audio.play('click');
          boxDraft = JSON.parse(JSON.stringify(tpl));
          $('box-name').value = boxDraft.name || 'Шаблон';
          $('box-custom-color').value = boxDraft.color || '#f8fafc';
          $('box-accent-color').value = boxDraft.accentColor || '#2563eb';
          renderBoxModalControls();
          updateBoxModalPreview();
        };
        savedList.appendChild(btn);
      });
    } else {
      savedRow.classList.add('hidden');
    }

    const stylesBox = $('box-styles');
    stylesBox.innerHTML = '';
    DATA.BOX_STYLES.forEach(function (st) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'select-pill' + (boxDraft.style === st.id ? ' active' : '');
      btn.textContent = st.name + ' ($' + st.baseCost + ')';
      btn.title = st.desc;
      btn.onclick = function () {
        Audio.play('click');
        boxDraft.style = st.id;
        renderBoxModalControls();
        updateBoxModalPreview();
      };
      stylesBox.appendChild(btn);
    });

    const coversBox = $('box-covers');
    coversBox.innerHTML = '';
    DATA.BOX_COVERS.forEach(function (cv) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'select-pill' + (boxDraft.cover === cv.id ? ' active' : '');
      btn.textContent = cv.name;
      btn.onclick = function () {
        Audio.play('click');
        boxDraft.cover = cv.id;
        renderBoxModalControls();
        updateBoxModalPreview();
      };
      coversBox.appendChild(btn);
    });

    const colorsBox = $('box-colors');
    colorsBox.innerHTML = '';
    DATA.BOX_COLORS.forEach(function (col) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-btn' + (boxDraft.color.toLowerCase() === col.hex.toLowerCase() ? ' active' : '');
      btn.style.background = col.hex;
      btn.title = col.name;
      btn.onclick = function () {
        Audio.play('click');
        boxDraft.color = col.hex;
        $('box-custom-color').value = col.hex;
        renderBoxModalControls();
        updateBoxModalPreview();
      };
      colorsBox.appendChild(btn);
    });

    const extrasBox = $('box-extras');
    extrasBox.innerHTML = '';
    DATA.BOX_EXTRAS.forEach(function (ex) {
      const active = (boxDraft.extras || []).indexOf(ex.id) !== -1;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'select-pill' + (active ? ' active' : '');
      btn.textContent = ex.name + ' (+$' + ex.unitCost + ')';
      btn.onclick = function () {
        Audio.play('click');
        if (!boxDraft.extras) boxDraft.extras = [];
        const idx = boxDraft.extras.indexOf(ex.id);
        if (idx === -1) boxDraft.extras.push(ex.id);
        else boxDraft.extras.splice(idx, 1);
        renderBoxModalControls();
        updateBoxModalPreview();
      };
      extrasBox.appendChild(btn);
    });
  }

  function updateBoxModalPreview() {
    if (!boxDraft || !draft) return;
    const s = Engine.getState();
    const econ = Engine.calcBoxEconomics(boxDraft, draft.segmentId);
    $('box-unit-cost').textContent = fmtMoney(econ.unitCost) + ' / шт.';
    $('box-rating-bonus').textContent = '+' + econ.ratingBonus.toFixed(2);
    $('box-hype-bonus').textContent = '+' + econ.hypeBonus + '%';
    $('box-fan-bonus').textContent = '+' + econ.fanBonusPct + '%';

    if (BoxRenderer) {
      const tempCfg = JSON.parse(JSON.stringify(draft));
      tempCfg.box = boxDraft;
      BoxRenderer.drawBox($('boxPreviewCanvas'), tempCfg, {
        brandColor: s.brandColor,
        companyName: s.companyName,
        logo: s.logo
      });
    }
  }

  // ---- LOGO PICKER / CREATOR MODAL ----
  function getAvailableLogosForContext() {
    if (logoModalContext === 'game' && Engine.getState()) {
      return Engine.getAllLogos();
    }
    return DATA.LOGO_PRESETS.map(function (p) { return JSON.parse(JSON.stringify(p)); }).concat(startCustomLogos);
  }

  function getActiveLogoForContext() {
    const s = Engine.getState();
    if (logoModalContext === 'game' && s) return s.logo;
    return selectedStartLogo;
  }

  function openLogoModal(context, initialMode) {
    logoModalContext = context || 'game';
    logoModalMode = initialMode || 'pick';
    const cur = getActiveLogoForContext() || DATA.LOGO_PRESETS[0];
    const baseColor = logoModalContext === 'game' && Engine.getState() ? Engine.getState().brandColor : selectedStartColor;

    logoBuilderDraft = {
      name: 'Мій логотип',
      kind: 'vector',
      shape: cur.shape || 'rounded',
      bgColor: cur.bgColor || baseColor || '#2563eb',
      fgColor: cur.fgColor || '#ffffff',
      icon: cur.icon || 'spark',
      text: cur.text || ''
    };
    logoDrawMeta.bgColor = cur.bgColor || baseColor || '#2563eb';
    logoDrawMeta.shape = cur.shape || 'rounded';

    $('logo-custom-name').value = logoBuilderDraft.name;
    $('logo-text').value = logoBuilderDraft.text;
    $('logo-bg-color').value = logoBuilderDraft.bgColor;
    $('logo-fg-color').value = logoBuilderDraft.fgColor;

    $('logo-draw-name').value = logoDrawMeta.name;
    $('logo-draw-bg').value = logoDrawMeta.bgColor;
    $('logo-draw-color').value = logoDrawMeta.brushColor;
    $('logo-draw-size').value = logoDrawMeta.brushSize;
    clearDrawCanvas();

    switchLogoMode(logoModalMode);
    openModal('modal-logo');
  }

  function switchLogoMode(mode) {
    logoModalMode = mode;
    document.querySelectorAll('.logo-mode-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-logo-mode') === mode);
    });
    $('logo-panel-pick').classList.toggle('hidden', mode !== 'pick');
    $('logo-panel-builder').classList.toggle('hidden', mode !== 'builder');
    $('logo-panel-draw').classList.toggle('hidden', mode !== 'draw');

    $('btn-save-logo').classList.toggle('hidden', mode === 'pick');

    if (mode === 'pick') renderLogoPickGrid();
    else if (mode === 'builder') {
      renderLogoBuilderControls();
      requestAnimationFrame(updateLogoBuilderPreview);
    } else if (mode === 'draw') {
      renderLogoDrawControls();
      requestAnimationFrame(updateDrawPreview);
    }
  }

  function renderLogoPickGrid() {
    const grid = $('logo-pick-grid');
    grid.innerHTML = '';
    const all = getAvailableLogosForContext();
    const active = getActiveLogoForContext();

    all.forEach(function (logo) {
      const tile = document.createElement('button');
      tile.type = 'button';
      const isAct = active && active.id === logo.id;
      tile.className = 'logo-tile' + (isAct ? ' active' : '');
      const cv = document.createElement('canvas');
      const nameSpan = document.createElement('span');
      nameSpan.className = 'logo-tile-name';
      nameSpan.textContent = logo.name || 'Лого';
      tile.appendChild(cv);
      tile.appendChild(nameSpan);

      if (logo.isCustom) {
        const tag = document.createElement('span');
        tag.className = 'comp-badge-custom';
        tag.textContent = 'Власний';
        tile.appendChild(tag);
      }

      tile.addEventListener('click', function () {
        Audio.play('click');
        applySelectedLogo(logo);
        closeModal('modal-logo');
      });

      grid.appendChild(tile);
      if (LogoRenderer) LogoRenderer.renderLogoToCanvas(cv, logo, 48);
    });
  }

  function applySelectedLogo(logoObj) {
    if (logoModalContext === 'game' && Engine.getState()) {
      Engine.setCompanyLogo(logoObj);
    } else {
      selectedStartLogo = JSON.parse(JSON.stringify(logoObj));
      if (logoObj.bgColor) selectedStartColor = logoObj.bgColor;
      showStartModal(!$('btn-close-start').classList.contains('hidden'));
    }
  }

  function renderLogoBuilderControls() {
    const shapesBox = $('logo-shapes');
    shapesBox.innerHTML = '';
    DATA.LOGO_SHAPES.forEach(function (sh) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'select-pill' + (logoBuilderDraft.shape === sh.id ? ' active' : '');
      btn.textContent = sh.name;
      btn.onclick = function () {
        Audio.play('click');
        logoBuilderDraft.shape = sh.id;
        renderLogoBuilderControls();
        updateLogoBuilderPreview();
      };
      shapesBox.appendChild(btn);
    });

    const iconsBox = $('logo-icons');
    iconsBox.innerHTML = '';
    DATA.LOGO_ICONS.forEach(function (ic) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'select-pill' + (logoBuilderDraft.icon === ic.id ? ' active' : '');
      btn.textContent = ic.name;
      btn.onclick = function () {
        Audio.play('click');
        logoBuilderDraft.icon = ic.id;
        renderLogoBuilderControls();
        updateLogoBuilderPreview();
      };
      iconsBox.appendChild(btn);
    });

    const swBox = $('logo-bg-swatches');
    swBox.innerHTML = '';
    DATA.BRAND_COLORS.forEach(function (bc) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-btn' + (logoBuilderDraft.bgColor === bc.hex ? ' active' : '');
      btn.style.background = bc.hex;
      btn.onclick = function () {
        logoBuilderDraft.bgColor = bc.hex;
        $('logo-bg-color').value = bc.hex;
        renderLogoBuilderControls();
        updateLogoBuilderPreview();
      };
      swBox.appendChild(btn);
    });
  }

  function updateLogoBuilderPreview() {
    if (!logoBuilderDraft || !LogoRenderer) return;
    LogoRenderer.renderLogoToCanvas($('logoEditorCanvas'), logoBuilderDraft, 136);
  }

  function renderLogoDrawControls() {
    const shapesBox = $('logo-draw-shapes');
    shapesBox.innerHTML = '';
    DATA.LOGO_SHAPES.forEach(function (sh) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'select-pill' + (logoDrawMeta.shape === sh.id ? ' active' : '');
      btn.textContent = sh.name;
      btn.onclick = function () {
        Audio.play('click');
        logoDrawMeta.shape = sh.id;
        renderLogoDrawControls();
        updateDrawPreview();
      };
      shapesBox.appendChild(btn);
    });
    $('btn-draw-eraser').classList.toggle('active', !!logoDrawMeta.eraser);
    if ($('logoDrawCanvas') && $('logoDrawCanvas').parentElement) {
      $('logoDrawCanvas').parentElement.style.background = logoDrawMeta.bgColor;
    }
  }

  function clearDrawCanvas() {
    const cv = $('logoDrawCanvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    updateDrawPreview();
  }

  function updateDrawPreview() {
    const cv = $('logoDrawCanvas');
    if (!cv || !LogoRenderer) return;
    const dataUrl = cv.toDataURL('image/png');
    LogoRenderer.renderLogoToCanvas($('logo-draw-preview'), {
      kind: 'drawn',
      shape: logoDrawMeta.shape,
      bgColor: logoDrawMeta.bgColor,
      dataUrl: dataUrl
    }, 56);
  }

  // ---- START MODAL ----
  function showStartModal(canCancel) {
    const nickLabel = $('start-player-nick-label');
    if (nickLabel && Engine.getPlayerProfile) {
      const prof = Engine.getPlayerProfile();
      if (prof && prof.nick) {
        nickLabel.textContent = '👤 ' + prof.nick + (prof.tag ? '#' + prof.tag : '');
        nickLabel.classList.remove('hidden');
      } else {
        nickLabel.classList.add('hidden');
      }
    }
    const colorRow = $('brand-color-picker');
    colorRow.innerHTML = '';
    DATA.BRAND_COLORS.forEach(function (bc) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-btn' + (selectedStartColor === bc.hex ? ' active' : '');
      btn.style.background = bc.hex;
      btn.title = bc.name;
      btn.onclick = function () {
        selectedStartColor = bc.hex;
        if (selectedStartLogo && !selectedStartLogo.isCustom) {
          selectedStartLogo.bgColor = bc.hex;
        }
        showStartModal(canCancel);
      };
      colorRow.appendChild(btn);
    });

    // Start logo preview & quick presets
    if (LogoRenderer && $('start-logo-preview')) {
      LogoRenderer.renderLogoToCanvas($('start-logo-preview'), selectedStartLogo, 56);
    }
    const startGrid = $('start-logo-grid');
    if (startGrid) {
      startGrid.innerHTML = '';
      const startLogos = DATA.LOGO_PRESETS.slice(0, 6).concat(startCustomLogos);
      startLogos.forEach(function (lg) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'start-logo-mini' + (selectedStartLogo && selectedStartLogo.id === lg.id ? ' active' : '');
        btn.title = lg.name;
        const c = document.createElement('canvas');
        btn.appendChild(c);
        btn.onclick = function () {
          Audio.play('click');
          selectedStartLogo = JSON.parse(JSON.stringify(lg));
          if (lg.bgColor) selectedStartColor = lg.bgColor;
          showStartModal(canCancel);
        };
        startGrid.appendChild(btn);
        if (LogoRenderer) LogoRenderer.renderLogoToCanvas(c, lg, 28);
      });
    }

    const summary = Engine.getSaveSummary();
    if (summary) {
      $('continue-box').classList.remove('hidden');
      $('continue-summary').textContent =
        summary.companyName + ' • ' + summary.year + ' (Тиж. ' + summary.week + ') • ' + fmtMoney(summary.cash) +
        ' • 🏪 ' + (summary.storesCount || 0) + ' маг. • 🌍 ' + (1 + (summary.worldOfficesCount || 0)) + ' офіс(ів)' +
        (summary.isCoop ? ' • 🎮 2P' : '');
    } else {
      $('continue-box').classList.add('hidden');
    }

    const carryBox = $('carry-assets-box');
    const backup = Engine.getSavedAssetsBackup ? Engine.getSavedAssetsBackup() : null;
    if (carryBox) {
      if (backup && (backup.stores.length > 0 || backup.worldOffices.length > 0 || backup.officeTier > 0)) {
        const tierMeta = DATA.OFFICE_TIERS[backup.officeTier] || DATA.OFFICE_TIERS[0];
        carryBox.classList.remove('hidden');
        if ($('carry-assets-label')) {
          $('carry-assets-label').textContent =
            'Перенести у нову гру збережені магазини (' + backup.stores.length + ') та офіси (' + (1 + backup.worldOffices.length) + ', ' + (tierMeta ? tierMeta.name : 'Офіс') + ')';
        }
      } else {
        carryBox.classList.add('hidden');
      }
    }

    $('btn-close-start').classList.toggle('hidden', !canCancel);
    updateOfflineStatusUI();
    openModal('modal-start');
  }

  // ---- INIT & EVENTS ----
  function bindEvents() {
    // Tabs
    document.querySelectorAll('.tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.tab-btn').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        activeTab = btn.getAttribute('data-tab');
        Audio.play('click');
        renderTabContent();
      });
    });

    // Speed buttons
    [0, 1, 2, 4].forEach(function (sp) {
      $('btn-speed-' + sp).addEventListener('click', function () {
        Audio.play('click');
        Engine.setSpeed(sp);
      });
    });

    // Mute
    $('btn-mute').addEventListener('click', function () {
      const next = !Audio.isMuted();
      Audio.setMuted(next);
      $('btn-mute').textContent = next ? '🔇' : '🔊';
    });

    // Menu / Start
    $('btn-menu').addEventListener('click', function () {
      Engine.saveGame(false);
      showStartModal(true);
    });

    $('btn-close-start').addEventListener('click', function () {
      closeModal('modal-start');
    });

    $('btn-start-new').addEventListener('click', function () {
      const name = $('input-company-name').value.trim() || 'NovaPhone';
      const hqCountry = ($('input-hq-country') && $('input-hq-country').value.trim()) || 'Україна';
      const carryBox = $('carry-assets-box');
      const keepAssets = !!(carryBox && !carryBox.classList.contains('hidden') && $('chk-keep-assets') && $('chk-keep-assets').checked);
      Audio.play('launch');
      closeModal('modal-start');
      Engine.newGame(name, selectedStartColor, selectedStartLogo, hqCountry, keepAssets);
      OfficeRenderer.init($('officeCanvas'), Engine.getState);
    });
    $('btn-start-custom-logo').addEventListener('click', function () {
      Audio.play('click');
      openLogoModal('start', 'builder');
    });
    $('btn-change-logo').addEventListener('click', function () {
      Audio.play('click');
      openLogoModal('game', 'pick');
    });

    // Logo modal controls
    $('btn-close-logo').addEventListener('click', function () { closeModal('modal-logo'); });
    $('btn-cancel-logo').addEventListener('click', function () { closeModal('modal-logo'); });
    document.querySelectorAll('.logo-mode-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        Audio.play('click');
        switchLogoMode(btn.getAttribute('data-logo-mode'));
      });
    });
    $('btn-logo-go-builder').addEventListener('click', function () { switchLogoMode('builder'); });
    $('btn-logo-go-draw').addEventListener('click', function () { switchLogoMode('draw'); });

    $('logo-custom-name').addEventListener('input', function () {
      if (logoBuilderDraft) logoBuilderDraft.name = $('logo-custom-name').value;
    });
    $('logo-text').addEventListener('input', function () {
      if (logoBuilderDraft) {
        logoBuilderDraft.text = $('logo-text').value;
        updateLogoBuilderPreview();
      }
    });
    $('logo-bg-color').addEventListener('input', function () {
      if (logoBuilderDraft) {
        logoBuilderDraft.bgColor = $('logo-bg-color').value;
        updateLogoBuilderPreview();
      }
    });
    $('logo-fg-color').addEventListener('input', function () {
      if (logoBuilderDraft) {
        logoBuilderDraft.fgColor = $('logo-fg-color').value;
        updateLogoBuilderPreview();
      }
    });

    // Drawing canvas pointer events
    const drawCv = $('logoDrawCanvas');
    function getDrawPos(e) {
      const rect = drawCv.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * drawCv.width,
        y: ((e.clientY - rect.top) / rect.height) * drawCv.height
      };
    }
    function strokeDrawSegment(from, to) {
      const ctx = drawCv.getContext('2d');
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = logoDrawMeta.brushSize;
      if (logoDrawMeta.eraser) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = logoDrawMeta.brushColor;
      }
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      ctx.restore();
    }
    drawCv.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      drawCv.setPointerCapture(e.pointerId);
      isDrawingLogo = true;
      lastDrawPt = getDrawPos(e);
      strokeDrawSegment(lastDrawPt, { x: lastDrawPt.x + 0.1, y: lastDrawPt.y + 0.1 });
    });
    drawCv.addEventListener('pointermove', function (e) {
      if (!isDrawingLogo || !lastDrawPt) return;
      const pt = getDrawPos(e);
      strokeDrawSegment(lastDrawPt, pt);
      lastDrawPt = pt;
    });
    function endLogoStroke() {
      if (!isDrawingLogo) return;
      isDrawingLogo = false;
      lastDrawPt = null;
      updateDrawPreview();
    }
    drawCv.addEventListener('pointerup', endLogoStroke);
    drawCv.addEventListener('pointercancel', endLogoStroke);

    $('logo-draw-color').addEventListener('input', function () {
      logoDrawMeta.brushColor = $('logo-draw-color').value;
      logoDrawMeta.eraser = false;
      $('btn-draw-eraser').classList.remove('active');
    });
    $('logo-draw-bg').addEventListener('input', function () {
      logoDrawMeta.bgColor = $('logo-draw-bg').value;
      if (drawCv.parentElement) drawCv.parentElement.style.background = logoDrawMeta.bgColor;
      updateDrawPreview();
    });
    $('logo-draw-size').addEventListener('input', function () {
      logoDrawMeta.brushSize = parseInt($('logo-draw-size').value, 10) || 8;
    });
    $('btn-draw-eraser').addEventListener('click', function () {
      logoDrawMeta.eraser = !logoDrawMeta.eraser;
      $('btn-draw-eraser').classList.toggle('active', logoDrawMeta.eraser);
    });
    $('btn-draw-clear').addEventListener('click', function () {
      Audio.play('click');
      clearDrawCanvas();
    });

    $('btn-save-logo').addEventListener('click', function () {
      let newLogo = null;
      if (logoModalMode === 'builder' && logoBuilderDraft) {
        newLogo = JSON.parse(JSON.stringify(logoBuilderDraft));
        newLogo.name = $('logo-custom-name').value.trim() || 'Мій логотип';
        newLogo.kind = 'vector';
      } else if (logoModalMode === 'draw') {
        newLogo = {
          name: $('logo-draw-name').value.trim() || 'Малюнок',
          kind: 'drawn',
          shape: logoDrawMeta.shape,
          bgColor: logoDrawMeta.bgColor,
          dataUrl: drawCv.toDataURL('image/png')
        };
      }
      if (!newLogo) return;

      Audio.play('unlock');
      if (logoModalContext === 'game' && Engine.getState()) {
        Engine.saveCustomLogo(newLogo);
      } else {
        newLogo.id = 'logo_start_' + Date.now();
        newLogo.isCustom = true;
        startCustomLogos.push(newLogo);
        selectedStartLogo = JSON.parse(JSON.stringify(newLogo));
        if (newLogo.bgColor) selectedStartColor = newLogo.bgColor;
        showStartModal(!$('btn-close-start').classList.contains('hidden'));
      }
      closeModal('modal-logo');
    });
    $('input-company-name').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') $('btn-start-new').click();
    });

    $('btn-continue-game').addEventListener('click', function () {
      if (Engine.loadGame()) {
        Audio.play('click');
        closeModal('modal-start');
        OfficeRenderer.init($('officeCanvas'), Engine.getState);
      }
    });

    // Offline PWA install & save export/import
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredInstallPrompt = e;
      if ($('btn-install-pwa')) $('btn-install-pwa').classList.remove('hidden');
    });
    window.addEventListener('appinstalled', function () {
      deferredInstallPrompt = null;
      if ($('btn-install-pwa')) $('btn-install-pwa').classList.add('hidden');
      setOfflineCached(true);
      showToast('Гру встановлено на пристрій!', 'success');
    });
    window.addEventListener('online', updateOfflineStatusUI);
    window.addEventListener('offline', updateOfflineStatusUI);

    $('btn-install-pwa').addEventListener('click', function () {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then(function () {
        deferredInstallPrompt = null;
        $('btn-install-pwa').classList.add('hidden');
      }).catch(function () {});
    });

    $('btn-export-save').addEventListener('click', function () {
      const json = Engine.exportSaveJson();
      if (!json) {
        showToast('Немає збереженої гри для експорту.', 'warn');
        return;
      }
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'smartphone-business-save.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Файл збереження завантажено!', 'success');
    });

    $('btn-import-save').addEventListener('click', function () {
      $('input-import-save').click();
    });
    $('input-import-save').addEventListener('change', function (e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        const res = Engine.importSaveJson(reader.result);
        if (res.ok) {
          Audio.play('launch');
          closeModal('modal-start');
          OfficeRenderer.init($('officeCanvas'), Engine.getState);
        } else {
          Audio.play('error');
          showToast(res.error, 'error');
        }
        $('input-import-save').value = '';
      };
      reader.readAsText(file);
    });

    // Rename
    $('btn-rename-company').addEventListener('click', function () {
      const s = Engine.getState();
      if (!s) return;
      $('input-rename-company').value = s.companyName;
      openModal('modal-rename');
    });
    $('btn-cancel-rename').addEventListener('click', function () { closeModal('modal-rename'); });
    $('btn-save-rename').addEventListener('click', function () {
      Engine.renameCompany($('input-rename-company').value);
      closeModal('modal-rename');
    });
    $('input-rename-company').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') $('btn-save-rename').click();
    });

    // Stage buttons
    $('btn-create-phone').addEventListener('click', function () {
      Audio.play('click');
      openCreatorModal();
    });

    $('btn-office-upgrade').addEventListener('click', function () {
      const res = Engine.upgradeOffice();
      if (res.ok) Audio.play('launch');
      else {
        Audio.play('error');
        showToast(res.error, 'error');
      }
    });

    if ($('btn-open-world-offices')) {
      $('btn-open-world-offices').addEventListener('click', function () {
        Audio.play('click');
        openWorldOfficesModal();
      });
    }
    if ($('news-ticker-bar')) {
      $('news-ticker-bar').addEventListener('click', function () {
        Audio.play('click');
        openNewsModal();
      });
      $('news-ticker-bar').addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          Audio.play('click');
          openNewsModal();
        }
      });
    }
    if ($('btn-close-news')) {
      $('btn-close-news').addEventListener('click', function () {
        closeModal('modal-news');
      });
    }
    if ($('btn-save-player-nick')) {
      const submitNick = function () {
        const inp = $('input-player-nick');
        const res = Engine.setPlayerNickname(inp ? inp.value : '');
        if (res.ok) {
          Audio.play('unlock');
          if ($('nick-error-msg')) $('nick-error-msg').textContent = '';
          closeModal('modal-nickname');
          showStartModal(false);
        } else {
          Audio.play('error');
          if ($('nick-error-msg')) $('nick-error-msg').textContent = res.error;
        }
      };
      $('btn-save-player-nick').addEventListener('click', submitNick);
      if ($('input-player-nick')) {
        $('input-player-nick').addEventListener('keydown', function (e) {
          if (e.key === 'Enter') submitNick();
        });
      }
    }
    if ($('btn-open-friends')) {
      $('btn-open-friends').addEventListener('click', function () {
        Audio.play('click');
        openFriendsModal();
      });
    }
    if ($('btn-close-friends')) {
      $('btn-close-friends').addEventListener('click', function () {
        closeModal('modal-friends');
      });
    }
    if ($('btn-copy-friend-code')) {
      $('btn-copy-friend-code').addEventListener('click', function () {
        const code = Engine.exportMyFriendCode ? Engine.exportMyFriendCode() : '';
        const box = $('friends-my-code-box');
        if (box) {
          box.value = code;
          box.select();
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(function () {
            Audio.play('click');
            showToast('Код друга скопійовано! Надішліть його другу.', 'success');
          }).catch(function () {
            try { document.execCommand('copy'); } catch (e) {}
            showToast('Код виділено — натисніть Ctrl+C.', 'info');
          });
        } else {
          try { document.execCommand('copy'); } catch (e) {}
          showToast('Код друга готовий! Скопіюйте його з поля.', 'success');
        }
      });
    }
    if ($('btn-add-friend')) {
      const doAddFriend = function () {
        const inp = $('input-add-friend');
        const res = Engine.addFriendByInput(inp ? inp.value : '');
        if (res.ok) {
          Audio.play('unlock');
          if (inp) inp.value = '';
          renderFriendsModal();
        } else {
          Audio.play('error');
          showToast(res.error, 'error');
        }
      };
      $('btn-add-friend').addEventListener('click', doAddFriend);
      if ($('input-add-friend')) {
        $('input-add-friend').addEventListener('keydown', function (e) {
          if (e.key === 'Enter') doAddFriend();
        });
      }
    }

    // Friends / Alliance / Coop subtabs & controls
    document.querySelectorAll('#friends-subtabs .chip-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        Audio.play('click');
        activeFriendsSubtab = btn.getAttribute('data-fsub') || 'friends';
        renderFriendsModal();
      });
    });
    if ($('btn-create-alliance')) {
      $('btn-create-alliance').addEventListener('click', function () {
        const name = $('ally-name-input') ? $('ally-name-input').value : '';
        const tag = $('ally-tag-input') ? $('ally-tag-input').value : '';
        const res = Engine.createAlliance(name, tag, selectedAllyIcon, selectedAllyFocus);
        if (res.ok) {
          Audio.play('unlock');
          if ($('ally-name-input')) $('ally-name-input').value = '';
          if ($('ally-tag-input')) $('ally-tag-input').value = '';
        } else {
          Audio.play('error');
          showToast(res.error, 'error');
        }
      });
    }
    if ($('btn-join-alliance')) {
      $('btn-join-alliance').addEventListener('click', function () {
        const code = $('ally-join-code-input') ? $('ally-join-code-input').value : '';
        const res = Engine.joinAllianceByCode(code);
        if (res.ok) {
          Audio.play('unlock');
          if ($('ally-join-code-input')) $('ally-join-code-input').value = '';
        } else {
          Audio.play('error');
          showToast(res.error, 'error');
        }
      });
    }
    if ($('btn-start-coop')) {
      $('btn-start-coop').addEventListener('click', function () {
        const nick = $('coop-p2-nick') ? $('coop-p2-nick').value : '';
        const comp = $('coop-p2-company') ? $('coop-p2-company').value : '';
        const country = $('coop-p2-country') ? $('coop-p2-country').value : 'Польща';
        const turns = $('coop-turns-select') ? parseInt($('coop-turns-select').value, 10) : 4;
        const shareAlly = $('coop-share-ally') ? $('coop-share-ally').checked : true;
        const res = Engine.startCoopHotseat(nick, comp, country, '#16a34a', turns, shareAlly);
        if (res.ok) {
          Audio.play('launch');
          closeModal('modal-friends');
        } else {
          Audio.play('error');
          showToast(res.error, 'error');
        }
      });
    }
    if ($('btn-coop-switch-turn')) {
      $('btn-coop-switch-turn').addEventListener('click', function () {
        const res = Engine.switchCoopTurn();
        if (res.ok) Audio.play('launch');
        else showToast(res.error, 'error');
      });
    }
    if ($('btn-coop-stop')) {
      $('btn-coop-stop').addEventListener('click', function () {
        Audio.play('click');
        Engine.stopCoopHotseat();
      });
    }
    if ($('btn-publish-pr')) {
      $('btn-publish-pr').addEventListener('click', function () {
        const headline = $('news-pr-input') ? $('news-pr-input').value : '';
        const res = Engine.publishPressRelease(headline);
        if (res.ok) {
          Audio.play('unlock');
          if ($('news-pr-input')) $('news-pr-input').value = '';
          Engine.markAllNewsRead();
        } else {
          Audio.play('error');
          showToast(res.error, 'error');
        }
      });
    }
    if ($('btn-close-world-offices')) {
      $('btn-close-world-offices').addEventListener('click', function () {
        closeModal('modal-world-offices');
      });
    }
    if ($('btn-wo-mode-new')) {
      $('btn-wo-mode-new').addEventListener('click', function () {
        Audio.play('click');
        woMode = 'new';
        renderWorldOfficesModal();
      });
    }
    if ($('btn-wo-mode-hq')) {
      $('btn-wo-mode-hq').addEventListener('click', function () {
        const s = Engine.getState();
        Audio.play('click');
        woMode = 'hq';
        if (s) {
          woSelectedPoint = s.hqCoords ? { x: s.hqCoords.x, y: s.hqCoords.y } : { x: 0.565, y: 0.295 };
          if ($('wo-country-input')) $('wo-country-input').value = s.hqCountry || 'Україна';
        }
        renderWorldOfficesModal();
      });
    }
    if ($('worldMapCanvas')) {
      $('worldMapCanvas').addEventListener('click', function (e) {
        if (!WorldMapRenderer) return;
        const coords = WorldMapRenderer.getNormalizedCoords($('worldMapCanvas'), e.clientX, e.clientY);
        woSelectedPoint = coords;
        const near = WorldMapRenderer.findNearestPreset(coords.x, coords.y);
        if (near && $('wo-country-input')) {
          $('wo-country-input').value = near.name;
        }
        Audio.play('click');
        redrawWorldMap();
      });
    }
    if ($('wo-country-input')) {
      $('wo-country-input').addEventListener('input', function () {
        redrawWorldMap();
      });
    }
    if ($('btn-wo-place')) {
      $('btn-wo-place').addEventListener('click', function () {
        const country = ($('wo-country-input') && $('wo-country-input').value.trim()) || '';
        if (woMode === 'hq') {
          const res = Engine.setHqLocation(country, woSelectedPoint.x, woSelectedPoint.y);
          if (res.ok) Audio.play('unlock');
          else {
            Audio.play('error');
            showToast(res.error, 'error');
          }
        } else {
          const res = Engine.openWorldOffice(country, woTypeId, woSelectedPoint.x, woSelectedPoint.y);
          if (res.ok) Audio.play('unlock');
          else {
            Audio.play('error');
            showToast(res.error, 'error');
          }
        }
      });
    }

    $('btn-open-bank').addEventListener('click', function () {
      Audio.play('click');
      renderBankModal();
      openModal('modal-bank');
    });
    $('btn-close-bank').addEventListener('click', function () { closeModal('modal-bank'); });
    $('btn-loan-15k').addEventListener('click', function () {
      const res = Engine.takeLoan(15000);
      if (!res.ok) showToast(res.error, 'error');
      else Audio.play('coin');
      renderBankModal();
    });
    $('btn-loan-50k').addEventListener('click', function () {
      const res = Engine.takeLoan(50000);
      if (!res.ok) showToast(res.error, 'error');
      else Audio.play('coin');
      renderBankModal();
    });
    $('btn-repay-10k').addEventListener('click', function () {
      const res = Engine.repayLoan(10000);
      if (!res.ok) showToast(res.error, 'error');
      else Audio.play('click');
      renderBankModal();
    });
    $('btn-repay-all').addEventListener('click', function () {
      const s = Engine.getState();
      const res = Engine.repayLoan(s.debt);
      if (!res.ok) showToast(res.error, 'error');
      else Audio.play('click');
      renderBankModal();
    });
    $('btn-loan-custom').addEventListener('click', function () {
      const raw = Math.round(Number($('bank-custom-amount').value));
      if (!isFinite(raw) || raw < 500) {
        showToast('Введіть суму від $500.', 'error');
        return;
      }
      const res = Engine.takeLoan(raw);
      if (!res.ok) showToast(res.error, 'error');
      else Audio.play('coin');
      renderBankModal();
    });
    $('btn-repay-custom').addEventListener('click', function () {
      const raw = Math.round(Number($('bank-custom-amount').value));
      if (!isFinite(raw) || raw <= 0) {
        showToast('Введіть коректну суму погашення.', 'error');
        return;
      }
      const res = Engine.repayLoan(raw);
      if (!res.ok) showToast(res.error, 'error');
      else Audio.play('click');
      renderBankModal();
    });

    // Active sales delegated actions
    $('active-sales-list').addEventListener('click', function (e) {
      const btn = e.target.closest('button[data-act]');
      if (!btn) return;
      const id = btn.getAttribute('data-id');
      const act = btn.getAttribute('data-act');
      Audio.play('click');
      if (act === 'price-down') Engine.updatePhonePrice(id, -20);
      else if (act === 'price-up') Engine.updatePhonePrice(id, 20);
      else if (act === 'stop') Engine.discontinuePhone(id);
    });
    $('active-sales-list').addEventListener('change', function (e) {
      const inp = e.target.closest('input[data-act="price-input"]');
      if (!inp) return;
      const val = parseInt(inp.value, 10);
      if (!isFinite(val)) return;
      Engine.setPhonePrice(inp.getAttribute('data-id'), val);
    });
    $('active-sales-list').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target && e.target.getAttribute('data-act') === 'price-input') {
        e.target.blur();
      }
    });

    // Phone Creator controls
    $('btn-close-creator').addEventListener('click', function () { closeModal('modal-creator'); });
    $('btn-cancel-creator').addEventListener('click', function () { closeModal('modal-creator'); });
    $('btn-random-name').addEventListener('click', function () {
      const s = Engine.getState();
      $('cr-model-name').value = generateRandomModelName(s ? s.companyName : 'Nova', draft ? draft.deviceType : 'phone');
      updateCreatorPreview();
    });
    $('cr-model-name').addEventListener('input', updateCreatorPreview);
    $('cr-custom-color').addEventListener('input', function () {
      if (!draft) return;
      draft.bodyColor = 'custom';
      draft.customBodyHex = $('cr-custom-color').value;
      document.querySelectorAll('#cr-colors .swatch-btn').forEach(function (b) { b.classList.remove('active'); });
      updateCreatorPreview();
    });
    $('cr-use-gradient').addEventListener('change', function () {
      if (!draft) return;
      draft.customBodyGradient = $('cr-use-gradient').checked;
      if (draft.customBodyGradient && draft.bodyColor !== 'custom') {
        draft.customBodyHex = $('cr-custom-color').value;
        draft.bodyColor = 'custom';
      }
      $('cr-custom-color2').classList.toggle('hidden', !draft.customBodyGradient);
      renderCreatorForm();
      updateCreatorPreview();
    });
    $('cr-custom-color2').addEventListener('input', function () {
      if (!draft) return;
      draft.bodyColor = 'custom';
      draft.customBodyGradient = true;
      draft.customBodyHex2 = $('cr-custom-color2').value;
      updateCreatorPreview();
    });
    $('cr-price-slider').addEventListener('input', function () {
      if (!draft) return;
      draft.retailPrice = parseInt($('cr-price-slider').value, 10) || 200;
      $('cr-price-input').value = draft.retailPrice;
      updateCreatorPreview();
    });
    $('cr-price-input').addEventListener('input', function () {
      if (!draft) return;
      const val = parseInt($('cr-price-input').value, 10);
      if (isFinite(val)) {
        draft.retailPrice = Math.max(50, Math.min(12000, val));
        updateCreatorPreview();
      }
    });
    $('cr-price-input').addEventListener('change', function () {
      if (!draft) return;
      const val = parseInt($('cr-price-input').value, 10);
      draft.retailPrice = isFinite(val) ? Math.max(50, Math.min(12000, val)) : 190;
      $('cr-price-input').value = draft.retailPrice;
      updateCreatorPreview();
    });
    $('cr-marketing').addEventListener('change', updateCreatorPreview);

    $('btn-launch-dev').addEventListener('click', function () {
      if (!draft) return;
      draft.modelName = $('cr-model-name').value.trim() || 'Nova One';
      const res = Engine.startPhoneProject(draft);
      if (res.ok) {
        Audio.play('launch');
        closeModal('modal-creator');
      } else {
        Audio.play('error');
        $('cr-error-msg').textContent = res.error;
      }
    });

    // Phone Creator preview toggle & box designer button
    $('btn-prev-phone').addEventListener('click', function () {
      Audio.play('click');
      creatorPreviewMode = 'phone';
      $('btn-prev-phone').classList.add('active');
      $('btn-prev-box').classList.remove('active');
      updateCreatorPreview();
    });
    $('btn-prev-box').addEventListener('click', function () {
      Audio.play('click');
      creatorPreviewMode = 'box';
      $('btn-prev-box').classList.add('active');
      $('btn-prev-phone').classList.remove('active');
      updateCreatorPreview();
    });
    $('btn-open-box-designer').addEventListener('click', function () {
      Audio.play('click');
      openBoxModal();
    });

    // Box Designer modal controls
    $('btn-close-box').addEventListener('click', function () { closeModal('modal-box'); });
    $('btn-cancel-box').addEventListener('click', function () { closeModal('modal-box'); });
    $('box-name').addEventListener('input', function () {
      if (boxDraft) boxDraft.name = $('box-name').value;
    });
    $('box-custom-color').addEventListener('input', function () {
      if (boxDraft) {
        boxDraft.color = $('box-custom-color').value;
        renderBoxModalControls();
        updateBoxModalPreview();
      }
    });
    $('box-accent-color').addEventListener('input', function () {
      if (boxDraft) {
        boxDraft.accentColor = $('box-accent-color').value;
        updateBoxModalPreview();
      }
    });
    $('btn-save-box-template').addEventListener('click', function () {
      if (!boxDraft) return;
      boxDraft.name = $('box-name').value.trim() || 'Коробка';
      Audio.play('unlock');
      Engine.saveCustomBox(boxDraft);
      renderBoxModalControls();
    });
    $('btn-apply-box').addEventListener('click', function () {
      if (!boxDraft || !draft) return;
      boxDraft.name = $('box-name').value.trim() || 'Коробка';
      draft.box = JSON.parse(JSON.stringify(boxDraft));
      Audio.play('click');
      closeModal('modal-box');
      renderCreatorForm();
      updateCreatorPreview();
    });

    // Release modal
    $('btn-rel-phone').addEventListener('click', function () {
      Audio.play('click');
      releasePreviewMode = 'phone';
      $('btn-rel-phone').classList.add('active');
      $('btn-rel-box').classList.remove('active');
      renderReleasePreview();
    });
    $('btn-rel-box').addEventListener('click', function () {
      Audio.play('click');
      releasePreviewMode = 'box';
      $('btn-rel-box').classList.add('active');
      $('btn-rel-phone').classList.remove('active');
      renderReleasePreview();
    });
    $('btn-release-now').addEventListener('click', function () {
      const s = Engine.getState();
      if (s && s.pendingRelease) showReleaseModal(s.pendingRelease);
    });
    $('btn-confirm-release').addEventListener('click', function () {
      Audio.play('coin');
      closeModal('modal-release');
      Engine.confirmReleasePhone();
    });

    // Game Over restart
    $('btn-gameover-restart').addEventListener('click', function () {
      closeModal('modal-gameover');
      showStartModal(false);
    });

    // Custom component modal
    $('btn-close-cp').addEventListener('click', function () { closeModal('modal-custom-part'); });
    $('btn-cancel-cp').addEventListener('click', function () { closeModal('modal-custom-part'); });
    $('cp-name').addEventListener('input', function () {
      if (cpState) {
        cpState.params.name = $('cp-name').value;
      }
    });
    $('btn-confirm-cp').addEventListener('click', function () {
      if (!cpState) return;
      cpState.params.name = $('cp-name').value.trim();
      const res = Engine.createCustomComponent(cpState.cat, cpState.params);
      if (res.ok) {
        Audio.play('unlock');
        closeModal('modal-custom-part');
        if (cpState.fromCreator && draft) {
          draft[cpState.cat + 'Id'] = res.component.id;
          renderCreatorForm();
          updateCreatorPreview();
        }
      } else {
        Audio.play('error');
        $('cp-error-msg').textContent = res.error;
      }
    });

    // Keyboard shortcuts (disabled when typing or when any modal is open)
    document.addEventListener('keydown', function (e) {
      const tag = (e.target && e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
      if (document.querySelector('.modal-backdrop:not(.hidden)')) return;
      if (!Engine.getState()) return;
      if (e.code === 'Space') {
        e.preventDefault();
        Engine.togglePause();
      } else if (e.key === '1') {
        Engine.setSpeed(1);
      } else if (e.key === '2') {
        Engine.setSpeed(2);
      } else if (e.key === '3') {
        Engine.setSpeed(4);
      }
    });
  }

  function redrawWorldMap() {
    const s = Engine.getState();
    const canvas = $('worldMapCanvas');
    if (!s || !canvas || !WorldMapRenderer) return;
    WorldMapRenderer.drawWorldMap(canvas, s, woSelectedPoint, {
      mode: woMode,
      draftCountry: $('wo-country-input') ? $('wo-country-input').value : ''
    });
  }

  function openWorldOfficesModal() {
    const s = Engine.getState();
    if (!s) return;
    woMode = 'new';
    woRenamingId = null;
    if (!woSelectedPoint) {
      woSelectedPoint = { x: 0.506, y: 0.285 };
    }
    if ($('wo-country-input') && !$('wo-country-input').value.trim()) {
      $('wo-country-input').value = 'Німеччина';
    }
    openModal('modal-world-offices');
    renderWorldOfficesModal();
  }

  function renderWorldOfficesModal() {
    const s = Engine.getState();
    if (!s || !$('modal-world-offices')) return;

    if ($('btn-wo-mode-new')) $('btn-wo-mode-new').classList.toggle('active', woMode === 'new');
    if ($('btn-wo-mode-hq')) $('btn-wo-mode-hq').classList.toggle('active', woMode === 'hq');
    if ($('wo-type-section')) $('wo-type-section').classList.toggle('hidden', woMode === 'hq');

    // Quick country preset chips
    const presetWrap = $('wo-country-presets');
    if (presetWrap) {
      presetWrap.innerHTML = '';
      (DATA.WORLD_COUNTRY_PRESETS || []).forEach(function (p) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'chip-btn';
        chip.textContent = p.name;
        chip.onclick = function () {
          Audio.play('click');
          woSelectedPoint = { x: p.x, y: p.y };
          if ($('wo-country-input')) $('wo-country-input').value = p.name;
          redrawWorldMap();
        };
        presetWrap.appendChild(chip);
      });
    }

    // Office type cards
    const typeWrap = $('wo-type-grid');
    const types = DATA.WORLD_OFFICE_TYPES || [];
    if (typeWrap) {
      typeWrap.innerHTML = '';
      types.forEach(function (t) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'wo-type-card' + (woTypeId === t.id ? ' active' : '');
        btn.innerHTML =
          '<div><strong>' + t.icon + ' ' + t.name + '</strong></div>' +
          '<div class="muted-text" style="font-size:12px">' + fmtMoney(t.openCost) + ' • +' + t.extraStaff + ' місць • +' + t.rpBonus + ' RP • +' + t.salesBoostPct + '% продж.</div>';
        btn.onclick = function () {
          Audio.play('click');
          woTypeId = t.id;
          renderWorldOfficesModal();
        };
        typeWrap.appendChild(btn);
      });
    }

    const activeType = types.find(function (t) { return t.id === woTypeId; }) || types[0];
    const placeBtn = $('btn-wo-place');
    if (placeBtn) {
      if (woMode === 'hq') {
        placeBtn.textContent = 'Зберегти країну та позицію HQ';
        placeBtn.disabled = false;
      } else {
        placeBtn.textContent = 'Розмістити офіс (' + fmtMoney(activeType ? activeType.openCost : 8000) + ')';
        placeBtn.disabled = !!(activeType && s.cash < activeType.openCost);
      }
    }

    // Summary strip
    const sum = Engine.getWorldOfficesSummary();
    const sumEl = $('wo-summary');
    if (sumEl) {
      sumEl.innerHTML =
        '<div class="summary-row"><span>Головний офіс (HQ):</span><strong>★ ' + (s.hqCountry || 'Україна') + '</strong></div>' +
        '<div class="summary-row"><span>Міжнародних офісів:</span><strong>' + sum.count + ' (+' + sum.extraStaff + ' робочих місць)</strong></div>' +
        '<div class="summary-row"><span>Сумарні бонуси:</span><strong>+' + sum.salesBoostPct + '% продажі • +' + sum.rpBonus + ' RP/тиж • +' + Math.round(sum.devSpeedBonus * 100) + '% швидк.</strong></div>' +
        '<div class="summary-row"><span>Оренда філій:</span><strong>' + fmtMoney(sum.weeklyRent) + '/тиж</strong></div>' +
        '<div class="hint-text" style="margin-top:4px;color:#16a34a">✓ Головний офіс, країни та філії зберігаються автоматично</div>';
    }

    // Opened offices list
    const listEl = $('wo-offices-list');
    if (listEl) {
      listEl.innerHTML = '';
      const offices = s.worldOffices || [];
      if (offices.length === 0) {
        listEl.innerHTML = '<div class="muted-text">Поки що відкрито лише головний офіс у країні: <strong>' + (s.hqCountry || 'Україна') + '</strong>. Натисніть на карту та додайте міжнародні філії!</div>';
      } else {
        offices.forEach(function (entry, idx) {
          const curIdx = types.findIndex(function (t) { return t.id === entry.typeId; });
          const def = types[curIdx] || types[0];
          const nextDef = curIdx >= 0 && curIdx < types.length - 1 ? types[curIdx + 1] : null;
          const card = document.createElement('div');
          card.className = 'item-card unlocked';
          card.innerHTML =
            '<div class="item-head">' +
              '<div>' +
                '<h4>' + def.icon + ' ' + entry.country + ' <span class="badge badge-good">' + def.name + '</span></h4>' +
                '<span class="muted-text">Відкрито: ' + entry.openedYear + ' Т' + entry.openedWeek + '</span>' +
              '</div>' +
              '<button class="btn btn-secondary btn-sm" data-act="focus">📍 На карті</button>' +
            '</div>' +
            '<div class="item-meta">' +
              '<span>Місця: <strong>+' + def.extraStaff + '</strong></span>' +
              '<span>Продажі: <strong>+' + def.salesBoostPct + '%</strong></span>' +
              '<span>R&amp;D: <strong>+' + def.rpBonus + ' RP/тиж</strong></span>' +
              '<span>Оренда: <strong>' + fmtMoney(def.weeklyRent) + '/тиж</strong></span>' +
            '</div>';

          card.querySelector('[data-act="focus"]').onclick = function () {
            woSelectedPoint = { x: entry.x, y: entry.y };
            if ($('wo-country-input')) $('wo-country-input').value = entry.country;
            redrawWorldMap();
          };

          if (woRenamingId === entry.id) {
            const renameRow = document.createElement('div');
            renameRow.className = 'wo-inline-rename';
            renameRow.innerHTML =
              '<input type="text" maxlength="32" value="' + entry.country + '" placeholder="Нова назва країни">' +
              '<button type="button" class="btn btn-primary btn-sm">Зберегти</button>' +
              '<button type="button" class="btn btn-secondary btn-sm">Скасувати</button>';
            const inp = renameRow.querySelector('input');
            const btns = renameRow.querySelectorAll('button');
            btns[0].onclick = function () {
              const res = Engine.renameWorldOffice(entry.id, inp.value);
              if (res.ok) {
                Audio.play('unlock');
                woRenamingId = null;
              } else {
                Audio.play('error');
                showToast(res.error, 'error');
              }
            };
            btns[1].onclick = function () {
              woRenamingId = null;
              renderWorldOfficesModal();
            };
            card.appendChild(renameRow);
          }

          const actRow = document.createElement('div');
          actRow.className = 'item-actions';

          const renameBtn = document.createElement('button');
          renameBtn.className = 'btn btn-secondary btn-sm';
          renameBtn.textContent = '✎ Змінити країну';
          renameBtn.onclick = function () {
            woRenamingId = entry.id;
            renderWorldOfficesModal();
          };
          actRow.appendChild(renameBtn);

          if (nextDef) {
            const upCost = Math.max(1000, nextDef.openCost - def.openCost);
            const upBtn = document.createElement('button');
            upBtn.className = 'btn btn-primary btn-sm';
            upBtn.disabled = s.cash < upCost;
            upBtn.textContent = 'До «' + nextDef.name + '» (' + fmtMoney(upCost) + ')';
            upBtn.onclick = function () {
              const res = Engine.upgradeWorldOffice(entry.id);
              if (res.ok) Audio.play('unlock');
              else {
                Audio.play('error');
                showToast(res.error, 'error');
              }
            };
            actRow.appendChild(upBtn);
          }

          const refund = Math.round(def.openCost * 0.3);
          const closeBtn = document.createElement('button');
          closeBtn.className = 'btn btn-danger-outline btn-sm';
          closeBtn.textContent = 'Закрити (+' + fmtMoney(refund) + ')';
          closeBtn.onclick = function () {
            const res = Engine.closeWorldOffice(entry.id);
            if (res.ok) Audio.play('click');
            else {
              Audio.play('error');
              showToast(res.error, 'error');
            }
          };
          actRow.appendChild(closeBtn);

          card.appendChild(actRow);
          listEl.appendChild(card);
        });
      }
    }

    redrawWorldMap();
    requestAnimationFrame(redrawWorldMap);
  }

  function openNewsModal() {
    const s = Engine.getState();
    if (!s) return;
    openModal('modal-news');
    Engine.markAllNewsRead();
    renderNewsModal();
  }

  function renderNewsModal() {
    const s = Engine.getState();
    if (!s || !$('modal-news')) return;

    // PR cooldown & button state
    const lastPr = typeof s.lastPrWeek === 'number' ? s.lastPrWeek : -10;
    const waitWeeks = Math.max(0, 6 - (s.totalWeeks - lastPr));
    const prBtn = $('btn-publish-pr');
    const prHint = $('news-pr-hint');
    if (prBtn) {
      prBtn.disabled = waitWeeks > 0 || s.cash < 1500;
    }
    if (prHint) {
      if (waitWeeks > 0) {
        prHint.textContent = 'Наступний прес-реліз можна випустити через ' + waitWeeks + ' тиж.';
      } else if (s.cash < 1500) {
        prHint.textContent = 'Потрібно $1,500 для публікації прес-релізу.';
      } else {
        prHint.textContent = 'Прес-реліз дає +15 фанатів, +12 хайпу активним моделям і +1 репутацію.';
      }
    }

    // Category filter pills
    const filterRow = $('news-filter-row');
    const categories = DATA.NEWS_CATEGORIES || [{ id: 'all', label: 'Усі', badgeClass: 'badge-info' }];
    if (filterRow) {
      filterRow.innerHTML = '';
      categories.forEach(function (cat) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'chip-btn' + (activeNewsFilter === cat.id ? ' active' : '');
        chip.textContent = cat.label;
        chip.onclick = function () {
          Audio.play('click');
          activeNewsFilter = cat.id;
          renderNewsModal();
        };
        filterRow.appendChild(chip);
      });
    }

    // Feed items
    const feedEl = $('news-feed-list');
    if (!feedEl) return;
    feedEl.innerHTML = '';
    const items = (s.news || []).map(function (it) { return normalizeNewsItem(it, s); }).filter(function (it) {
      return activeNewsFilter === 'all' || it.category === activeNewsFilter;
    });

    if (items.length === 0) {
      feedEl.innerHTML = '<div class="muted-text">У цій категорії поки що немає новин.</div>';
      return;
    }

    items.forEach(function (item) {
      const catMeta = categories.find(function (c) { return c.id === item.category; }) || { label: '📰 Новина', badgeClass: 'badge-info' };
      const card = document.createElement('article');
      card.className = 'news-article-card' + (!item.read ? ' unread' : '');
      card.innerHTML =
        '<div class="news-article-meta">' +
          '<span><strong>' + item.outlet + '</strong> • ' + item.year + ' рік, Тиж. ' + item.week + '</span>' +
          '<span class="badge ' + catMeta.badgeClass + '">' + catMeta.label + '</span>' +
        '</div>' +
        '<div class="news-article-title">' + item.headline + '</div>' +
        (item.body ? '<div class="news-article-body">' + item.body + '</div>' : '') +
        (item.impact ? '<span class="news-impact-pill">' + item.impact + '</span>' : '');
      feedEl.appendChild(card);
    });
  }

  function openFriendsModal() {
    openModal('modal-friends');
    renderFriendsModal();
  }

  function renderAllianceSubtab(s, prof) {
    const emptyEl = $('alliance-empty-view');
    const activeEl = $('alliance-active-view');
    if (!emptyEl || !activeEl) return;

    const ally = s ? s.alliance : null;
    emptyEl.classList.toggle('hidden', !!ally);
    activeEl.classList.toggle('hidden', !ally);

    if (!ally) {
      // Icons & focuses pickers
      const iconRow = $('ally-icon-row');
      if (iconRow) {
        iconRow.innerHTML = '';
        (DATA.ALLIANCE_ICONS || ['🛡️', '⚡', '🚀']).forEach(function (ic) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'chip-btn' + (selectedAllyIcon === ic ? ' active' : '');
          btn.textContent = ic;
          btn.onclick = function () {
            selectedAllyIcon = ic;
            renderAllianceSubtab(s, prof);
          };
          iconRow.appendChild(btn);
        });
      }
      const focusGrid = $('ally-focus-grid');
      if (focusGrid) {
        focusGrid.innerHTML = '';
        (DATA.ALLIANCE_FOCUSES || []).forEach(function (f) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ally-focus-card' + (selectedAllyFocus === f.id ? ' active' : '');
          btn.innerHTML = '<strong>' + f.name + '</strong><div class="muted-text" style="font-size:11.5px;margin-top:2px">' + f.desc + '</div>';
          btn.onclick = function () {
            selectedAllyFocus = f.id;
            renderAllianceSubtab(s, prof);
          };
          focusGrid.appendChild(btn);
        });
      }
      if ($('btn-create-alliance')) {
        $('btn-create-alliance').disabled = !s || s.cash < 5000;
      }
      return;
    }

    const bonuses = Engine.getAllianceBonuses ? Engine.getAllianceBonuses() : { rpBonus: 0, salesBoostPct: 0, unitCostDiscountPct: 0 };
    const focusObj = (DATA.ALLIANCE_FOCUSES || []).find(function (f) { return f.id === ally.focus; });
    const nextXp = ally.level >= 5 ? null : (ally.level * 100);
    const lastW = typeof ally.lastProjectWeek === 'number' ? ally.lastProjectWeek : -10;
    const waitW = s ? Math.max(0, 8 - (s.totalWeeks - lastW)) : 0;
    const allyCode = Engine.exportAllianceCode ? Engine.exportAllianceCode() : '';

    activeEl.innerHTML = '';

    const banner = document.createElement('div');
    banner.className = 'ally-banner-card';
    banner.innerHTML =
      '<div class="item-head">' +
        '<div>' +
          '<h3>' + (ally.icon || '🛡️') + ' [' + ally.tag + '] ' + ally.name + '</h3>' +
          '<span class="muted-text">' + (focusObj ? focusObj.name : '') + ' • Рівень <strong>' + ally.level + '/5</strong>' + (nextXp ? (' (XP: ' + (ally.xp || 0) + '/' + nextXp + ')') : ' (Макс.)') + '</span>' +
        '</div>' +
        '<span class="badge badge-good">Казна: ' + fmtMoney(ally.treasury || 0) + '</span>' +
      '</div>' +
      '<div class="item-meta">' +
        '<span>Продажі: <strong>+' + bonuses.salesBoostPct + '%</strong></span>' +
        '<span>R&amp;D: <strong>+' + bonuses.rpBonus + ' RP/тиж</strong></span>' +
        '<span>Знижка на деталі: <strong>-' + bonuses.unitCostDiscountPct + '%</strong></span>' +
        '<span>Учасників: <strong>' + (ally.members || []).length + '</strong></span>' +
      '</div>' +
      '<input type="text" id="ally-code-box" class="friends-code-input" readonly value="' + allyCode + '" title="Код запрошення в альянс">';

    const actRow = document.createElement('div');
    actRow.className = 'item-actions';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn btn-secondary btn-sm';
    copyBtn.textContent = '📋 Код альянсу';
    copyBtn.onclick = function () {
      const box = $('ally-code-box');
      if (box) box.select();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(allyCode).then(function () {
          showToast('Код альянсу скопійовано!', 'success');
        }).catch(function () {
          try { document.execCommand('copy'); } catch (e) {}
          showToast('Код виділено — натисніть Ctrl+C.', 'info');
        });
      } else {
        try { document.execCommand('copy'); } catch (e) {}
        showToast('Код альянсу готовий у полі.', 'success');
      }
    };
    actRow.appendChild(copyBtn);

    const contribBtn = document.createElement('button');
    contribBtn.type = 'button';
    contribBtn.className = 'btn btn-secondary btn-sm';
    contribBtn.disabled = !s || s.cash < 3000;
    contribBtn.textContent = '💰 Внести $3,000 (+35 XP)';
    contribBtn.onclick = function () {
      const res = Engine.contributeToAlliance(3000);
      if (res.ok) Audio.play('coin');
      else showToast(res.error, 'error');
    };
    actRow.appendChild(contribBtn);

    const projBtn = document.createElement('button');
    projBtn.type = 'button';
    projBtn.className = 'btn btn-primary btn-sm';
    projBtn.disabled = !s || waitW > 0 || ((ally.treasury || 0) + s.cash < 4000);
    projBtn.textContent = waitW > 0 ? ('Саміт (' + waitW + ' тиж.)') : '🚀 Спільний саміт ($4,000)';
    projBtn.onclick = function () {
      const res = Engine.launchAllianceProject();
      if (res.ok) Audio.play('unlock');
      else {
        Audio.play('error');
        showToast(res.error, 'error');
      }
    };
    actRow.appendChild(projBtn);

    const leaveBtn = document.createElement('button');
    leaveBtn.type = 'button';
    leaveBtn.className = 'btn btn-danger-outline btn-sm';
    leaveBtn.textContent = 'Вийти';
    leaveBtn.onclick = function () {
      Audio.play('click');
      Engine.leaveAlliance();
    };
    actRow.appendChild(leaveBtn);

    banner.appendChild(actRow);
    activeEl.appendChild(banner);

    // Members
    const memTitle = document.createElement('h4');
    memTitle.textContent = 'Учасники альянсу (' + (ally.members || []).length + ')';
    activeEl.appendChild(memTitle);

    (ally.members || []).forEach(function (m) {
      const mc = document.createElement('div');
      mc.className = 'item-card';
      mc.innerHTML =
        '<div class="item-head">' +
          '<div><strong>' + m.nick + '</strong> <span class="muted-text">• ' + (m.company || 'Tech') + '</span></div>' +
          (m.isSelf ? '<span class="badge badge-good">Ви</span>' : '<span class="badge badge-info">Учасник</span>') +
        '</div>';
      activeEl.appendChild(mc);
    });

    // Friends eligible to invite
    const invitable = (prof.friends || []).filter(function (f) {
      return !(ally.members || []).some(function (m) { return m.id === f.id || m.nick.toLowerCase() === f.nick.toLowerCase(); });
    });
    if (invitable.length > 0) {
      const invTitle = document.createElement('h4');
      invTitle.textContent = 'Запросити друзів в альянс';
      activeEl.appendChild(invTitle);
      invitable.forEach(function (f) {
        const ic = document.createElement('div');
        ic.className = 'item-card';
        ic.innerHTML =
          '<div class="item-head">' +
            '<div><strong>' + f.nick + '</strong> <span class="muted-text">• ' + f.company + '</span></div>' +
            '<button type="button" class="btn btn-primary btn-sm">+ Запросити</button>' +
          '</div>';
        ic.querySelector('button').onclick = function () {
          const res = Engine.inviteFriendToAlliance(f.id);
          if (res.ok) Audio.play('unlock');
          else showToast(res.error, 'error');
        };
        activeEl.appendChild(ic);
      });
    }
  }

  function renderCoopSubtab() {
    const setupEl = $('coop-setup-view');
    const activeEl = $('coop-active-view');
    if (!setupEl || !activeEl) return;

    const coop = Engine.getCoopStatus ? Engine.getCoopStatus() : { active: false };
    setupEl.classList.toggle('hidden', !!coop.active);
    activeEl.classList.toggle('hidden', !coop.active);

    if (!coop.active) return;

    activeEl.innerHTML = '';
    const head = document.createElement('div');
    head.className = 'card-subtle';
    head.innerHTML =
      '<div class="summary-row"><span>Поточний хід:</span><strong>🎮 ' + coop.players[coop.activePlayerIdx].nick + ' (' + coop.players[coop.activePlayerIdx].companyName + ')</strong></div>' +
      '<div class="summary-row"><span>До зміни ходу:</span><strong>' + coop.weeksLeftInTurn + ' з ' + coop.turnsPerSwitch + ' тиж.</strong></div>';
    activeEl.appendChild(head);

    const grid = document.createElement('div');
    grid.className = 'coop-vs-grid';
    coop.players.forEach(function (p, idx) {
      const isAct = idx === coop.activePlayerIdx;
      const card = document.createElement('div');
      card.className = 'coop-player-card' + (isAct ? ' active-turn' : '');
      card.innerHTML =
        '<div class="item-head">' +
          '<h4>' + p.nick + '</h4>' +
          (isAct ? '<span class="badge badge-good">Зараз грає</span>' : '<span class="badge badge-info">Очікує</span>') +
        '</div>' +
        '<div class="muted-text" style="margin-bottom:6px">' + p.companyName + ' • ' + p.country + (p.allianceName ? (' • ' + p.allianceName) : '') + '</div>' +
        '<div class="item-meta">' +
          '<span>Гроші: <strong>' + fmtMoney(p.cash) + '</strong></span>' +
          '<span>Продано: <strong>' + p.sold.toLocaleString('en-US') + ' шт.</strong></span>' +
          '<span>Фанати: <strong>' + p.fans + '</strong></span>' +
          '<span>Реп.: <strong>' + p.rep + '/100</strong></span>' +
        '</div>';
      grid.appendChild(card);
    });
    activeEl.appendChild(grid);

    const actions = document.createElement('div');
    actions.className = 'item-actions';
    const swBtn = document.createElement('button');
    swBtn.type = 'button';
    swBtn.className = 'btn btn-primary';
    swBtn.textContent = 'Передати хід гравцю ' + coop.players[1 - coop.activePlayerIdx].nick + ' →';
    swBtn.onclick = function () {
      const res = Engine.switchCoopTurn();
      if (res.ok) Audio.play('launch');
    };
    const stopBtn = document.createElement('button');
    stopBtn.type = 'button';
    stopBtn.className = 'btn btn-danger-outline';
    stopBtn.textContent = 'Завершити гру вдвох';
    stopBtn.onclick = function () {
      Audio.play('click');
      Engine.stopCoopHotseat();
    };
    actions.appendChild(swBtn);
    actions.appendChild(stopBtn);
    activeEl.appendChild(actions);
  }

  function renderFriendsModal() {
    if (!$('modal-friends')) return;
    const prof = Engine.getPlayerProfile();
    const s = Engine.getState();

    document.querySelectorAll('#friends-subtabs .chip-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-fsub') === activeFriendsSubtab);
    });
    if ($('friends-pane-list')) $('friends-pane-list').classList.toggle('hidden', activeFriendsSubtab !== 'friends');
    if ($('friends-pane-alliance')) $('friends-pane-alliance').classList.toggle('hidden', activeFriendsSubtab !== 'alliance');
    if ($('friends-pane-coop')) $('friends-pane-coop').classList.toggle('hidden', activeFriendsSubtab !== 'coop');

    if (activeFriendsSubtab === 'alliance') {
      renderAllianceSubtab(s, prof);
    } else if (activeFriendsSubtab === 'coop') {
      renderCoopSubtab();
    }

    if ($('friends-my-nick')) {
      $('friends-my-nick').textContent = '👤 ' + (prof.nick || 'Гравець') + (prof.tag ? '#' + prof.tag : '');
    }
    if ($('friends-my-stats')) {
      $('friends-my-stats').textContent = s
        ? (s.companyName + ' • ' + fmtMoney(s.cash) + ' • ' + (s.totalPhonesSold || 0).toLocaleString('en-US') + ' шт. продано')
        : 'Ще не запущено компанію';
    }
    if ($('friends-my-code-box') && Engine.exportMyFriendCode) {
      $('friends-my-code-box').value = Engine.exportMyFriendCode();
    }

    const listEl = $('friends-list');
    if (!listEl) return;
    listEl.innerHTML = '';

    const entries = [];
    if (s) {
      entries.push({
        isSelf: true,
        id: 'self',
        nick: prof.nick || 'Ви',
        tag: prof.tag || '0000',
        company: s.companyName,
        country: s.hqCountry || 'Україна',
        color: s.brandColor || '#2563eb',
        cash: Math.round(s.cash),
        fans: Math.round(s.fans),
        sold: s.totalPhonesSold || 0,
        rep: s.reputation || 15
      });
    }
    (prof.friends || []).forEach(function (f) {
      entries.push(Object.assign({ isSelf: false }, f));
    });

    entries.sort(function (a, b) {
      return (b.sold || 0) - (a.sold || 0) || (b.fans || 0) - (a.fans || 0);
    });

    if ((prof.friends || []).length === 0) {
      const hint = document.createElement('div');
      hint.className = 'muted-text';
      hint.textContent = 'Список друзів порожній. Впишіть нік друга або вставте його код SB-FRIEND-..., щоб порівнювати компанії та робити колаборації!';
      listEl.appendChild(hint);
    }

    entries.forEach(function (item, idx) {
      const card = document.createElement('div');
      card.className = 'item-card friend-card' + (item.isSelf ? ' friend-self-card' : '');
      const initial = (item.nick || 'G').slice(0, 1).toUpperCase();

      card.innerHTML =
        '<div class="item-head">' +
          '<div class="friend-head-left">' +
            '<span class="friend-rank-badge">#' + (idx + 1) + '</span>' +
            '<span class="friend-avatar" style="background:' + (item.color || '#2563eb') + '">' + initial + '</span>' +
            '<div>' +
              '<h4>' + item.nick + (item.tag ? '<span class="muted-text" style="font-weight:500">#' + item.tag + '</span>' : '') + (item.isSelf ? ' <span class="badge badge-good">Ви</span>' : '') + '</h4>' +
              '<span class="muted-text">' + (item.company || 'Tech') + ' • ' + (item.country || 'Україна') + (!item.isSelf ? ' • ❤️ ' + (item.friendship || 1) : '') + '</span>' +
            '</div>' +
          '</div>' +
          (item.bestModel ? '<span class="badge badge-info">📱 ' + item.bestModel + '</span>' : '') +
        '</div>' +
        '<div class="item-meta">' +
          '<span>Продано: <strong>' + (item.sold || 0).toLocaleString('en-US') + ' шт.</strong></span>' +
          '<span>Фанати: <strong>' + (item.fans || 0).toLocaleString('en-US') + '</strong></span>' +
          '<span>Бюджет: <strong>' + fmtMoney(item.cash || 0) + '</strong></span>' +
          '<span>Репутація: <strong>' + (item.rep || 15) + '/100</strong></span>' +
        '</div>';

      if (!item.isSelf) {
        const actRow = document.createElement('div');
        actRow.className = 'item-actions';

        const lastW = typeof item.lastCollabWeek === 'number' ? item.lastCollabWeek : -10;
        const waitW = s ? Math.max(0, 8 - (s.totalWeeks - lastW)) : 0;

        const collabBtn = document.createElement('button');
        collabBtn.className = 'btn btn-primary btn-sm';
        collabBtn.disabled = !s || waitW > 0 || s.cash < 2000;
        collabBtn.textContent = waitW > 0 ? ('Колаборація (' + waitW + ' тиж.)') : '🤝 Колаборація ($2,000)';
        collabBtn.onclick = function () {
          const res = Engine.collaborateWithFriend(item.id);
          if (res.ok) Audio.play('unlock');
          else {
            Audio.play('error');
            showToast(res.error, 'error');
          }
        };
        actRow.appendChild(collabBtn);

        if (s && s.alliance && !(s.alliance.members || []).some(function (m) { return m.id === item.id || m.nick.toLowerCase() === item.nick.toLowerCase(); })) {
          const allyInvBtn = document.createElement('button');
          allyInvBtn.className = 'btn btn-secondary btn-sm';
          allyInvBtn.textContent = '🛡️ В альянс';
          allyInvBtn.onclick = function () {
            const res = Engine.inviteFriendToAlliance(item.id);
            if (res.ok) Audio.play('unlock');
            else showToast(res.error, 'error');
          };
          actRow.appendChild(allyInvBtn);
        }

        const giftBtn = document.createElement('button');
        giftBtn.className = 'btn btn-secondary btn-sm';
        giftBtn.disabled = !s || s.cash < 1000;
        giftBtn.textContent = '🎁 Подарунок ($1,000)';
        giftBtn.onclick = function () {
          const res = Engine.giftFriend(item.id);
          if (res.ok) Audio.play('coin');
          else {
            Audio.play('error');
            showToast(res.error, 'error');
          }
        };
        actRow.appendChild(giftBtn);

        const rmBtn = document.createElement('button');
        rmBtn.className = 'btn btn-danger-outline btn-sm';
        rmBtn.textContent = '✕';
        rmBtn.title = 'Видалити зі списку друзів';
        rmBtn.onclick = function () {
          Audio.play('click');
          Engine.removeFriend(item.id);
        };
        actRow.appendChild(rmBtn);

        card.appendChild(actRow);
      }

      listEl.appendChild(card);
    });
  }

  function bindEngineEvents() {
    Engine.on('stateChange', function () {
      renderHUD();
      renderActiveSales();
      renderTabContent();
      if ($('modal-world-offices') && !$('modal-world-offices').classList.contains('hidden')) {
        renderWorldOfficesModal();
      }
      if ($('modal-news') && !$('modal-news').classList.contains('hidden')) {
        renderNewsModal();
      }
      if ($('modal-friends') && !$('modal-friends').classList.contains('hidden')) {
        renderFriendsModal();
      }
    });
    Engine.on('projectReady', function (payload) {
      showReleaseModal(payload);
    });
    Engine.on('eventTrigger', function (ev) {
      showEventModal(ev);
    });
    Engine.on('particle', function (p) {
      OfficeRenderer.spawnParticle(p.text, p.color, p.kind);
    });
    Engine.on('toast', function (t) {
      showToast(t.text, t.type);
    });
    Engine.on('bankruptcy', function (s) {
      $('gameover-summary').innerHTML =
        '<p>Компанія <strong>' + s.companyName + '</strong> пропрацювала до <strong>' + s.year + ' року</strong>.</p>' +
        '<p>Випущено моделей: <strong>' + s.phones.length + '</strong> • Продано смартфонів: <strong>' + s.totalPhonesSold.toLocaleString('en-US') + ' шт.</strong></p>';
      openModal('modal-gameover');
    });
  }

  function init() {
    bindEvents();
    bindEngineEvents();
    updateOfflineStatusUI();
    if (Engine.hasPlayerNickname && !Engine.hasPlayerNickname()) {
      closeModal('modal-start');
      openModal('modal-nickname');
      if ($('input-player-nick')) $('input-player-nick').focus();
    } else {
      showStartModal(false);
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    init: init,
    setOfflineCached: setOfflineCached
  };
})();
