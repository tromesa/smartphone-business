window.PhoneTycoon = window.PhoneTycoon || {};

window.PhoneTycoon.Engine = (function () {
  const SAVE_KEY = 'phone_tycoon_ua_save_v1';
  const PROFILE_KEY = 'phoneTycoonPlayerProfile_v1';
  const COOP_KEY = 'phone_tycoon_coop_v1';
  const ASSETS_KEY = 'phone_tycoon_assets_v1';
  const DATA = window.PhoneTycoon.DATA;

  let state = null;
  let profileCache = null;
  let coopSession = null;
  let tickTimer = null;
  let accumMs = 0;
  let lastFrameTs = 0;

  function loadPlayerProfile() {
    if (profileCache) return profileCache;
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && typeof p === 'object') {
          profileCache = {
            nick: String(p.nick || '').trim().slice(0, 24),
            tag: String(p.tag || ''),
            friends: Array.isArray(p.friends) ? p.friends : []
          };
          return profileCache;
        }
      }
    } catch (e) {}
    profileCache = { nick: '', tag: '', friends: [] };
    return profileCache;
  }

  function savePlayerProfile(prof) {
    profileCache = prof || loadPlayerProfile();
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profileCache));
    } catch (e) {}
  }

  function getPlayerProfile() {
    return loadPlayerProfile();
  }

  function hasPlayerNickname() {
    const prof = loadPlayerProfile();
    return !!(prof.nick && prof.nick.trim().length >= 2);
  }

  function setPlayerNickname(nick) {
    const prof = loadPlayerProfile();
    if (prof.nick && prof.nick.trim().length >= 2) {
      return { ok: false, error: 'Нікнейм вже встановлено один раз.' };
    }
    const clean = String(nick == null ? '' : nick).trim().slice(0, 24);
    if (clean.length < 2) {
      return { ok: false, error: 'Введіть нікнейм (мінімум 2 символи).' };
    }
    prof.nick = clean;
    if (!prof.tag) {
      prof.tag = String(1000 + Math.floor(Math.random() * 9000));
    }
    savePlayerProfile(prof);
    if (state) {
      state.playerNick = prof.nick;
      saveGame(true);
    }
    emit('toast', { text: 'Ласкаво просимо, ' + prof.nick + '!', type: 'success' });
    emit('stateChange', state);
    return { ok: true, profile: prof };
  }

  function exportMyFriendCode() {
    const prof = loadPlayerProfile();
    const nick = prof.nick || 'Гравець';
    const tag = prof.tag || '0001';
    const s = state;
    let bestModel = '';
    if (s && s.phones && s.phones.length > 0) {
      const sorted = s.phones.slice().sort(function (a, b) { return (b.totalUnits || 0) - (a.totalUnits || 0); });
      bestModel = (sorted[0] && sorted[0].config && sorted[0].config.modelName) || '';
    }
    const payload = {
      v: 1,
      nick: nick,
      tag: tag,
      company: (s && s.companyName) || 'NovaPhone',
      country: (s && s.hqCountry) || 'Україна',
      color: (s && s.brandColor) || '#2563eb',
      year: (s && s.year) || 2015,
      cash: s ? Math.round(s.cash) : 25000,
      fans: s ? Math.round(s.fans) : 50,
      sold: (s && s.totalPhonesSold) || 0,
      rep: (s && s.reputation) || 15,
      bestModel: bestModel
    };
    const json = JSON.stringify(payload);
    const b64 = btoa(unescape(encodeURIComponent(json)));
    return 'SB-FRIEND-' + b64;
  }

  function addFriendByInput(rawInput) {
    const prof = loadPlayerProfile();
    const raw = String(rawInput == null ? '' : rawInput).trim();
    if (!raw) {
      return { ok: false, error: 'Введіть нік друга або вставте код SB-FRIEND-...' };
    }

    if (raw.indexOf('SB-FRIEND-') === 0) {
      try {
        const b64 = raw.slice('SB-FRIEND-'.length).trim();
        const json = decodeURIComponent(escape(atob(b64)));
        const data = JSON.parse(json);
        if (!data || typeof data.nick !== 'string' || !data.nick.trim()) {
          return { ok: false, error: 'Невірний код друга.' };
        }
        const fNick = data.nick.trim().slice(0, 24);
        const fTag = String(data.tag || '0001').slice(0, 8);
        if (prof.nick && fNick.toLowerCase() === prof.nick.toLowerCase() && fTag === prof.tag) {
          return { ok: false, error: 'Не можна додати самого себе.' };
        }
        const existing = prof.friends.find(function (f) {
          return f.nick.toLowerCase() === fNick.toLowerCase() && (!f.tag || f.tag === fTag);
        });
        if (existing) {
          existing.tag = fTag;
          existing.company = String(data.company || existing.company).slice(0, 32);
          existing.country = String(data.country || existing.country).slice(0, 32);
          existing.color = String(data.color || existing.color);
          existing.year = Number(data.year) || existing.year;
          existing.cash = Number(data.cash) || existing.cash;
          existing.fans = Number(data.fans) || existing.fans;
          existing.sold = Number(data.sold) || existing.sold;
          existing.rep = Number(data.rep) || existing.rep;
          existing.bestModel = String(data.bestModel || existing.bestModel || '');
          existing.source = 'code';
          savePlayerProfile(prof);
          emit('toast', { text: 'Оновлено картку друга: ' + existing.nick + '!', type: 'success' });
          emit('stateChange', state);
          return { ok: true, friend: existing };
        }
        const added = {
          id: 'fr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          nick: fNick,
          tag: fTag,
          company: String(data.company || (fNick + ' Tech')).slice(0, 32),
          country: String(data.country || 'Україна').slice(0, 32),
          color: String(data.color || '#2563eb'),
          year: Number(data.year) || 2015,
          cash: Number(data.cash) || 25000,
          fans: Number(data.fans) || 50,
          sold: Number(data.sold) || 0,
          rep: Number(data.rep) || 15,
          bestModel: String(data.bestModel || ''),
          source: 'code',
          friendship: 1,
          lastCollabWeek: -10
        };
        prof.friends.unshift(added);
        savePlayerProfile(prof);
        emit('toast', { text: 'Додано друга за кодом: ' + added.nick + '#' + added.tag, type: 'success' });
        emit('stateChange', state);
        return { ok: true, friend: added };
      } catch (e) {
        return { ok: false, error: 'Не вдалося розпізнати код друга.' };
      }
    }

    // Add by nickname
    const cleanNick = raw.slice(0, 24);
    if (cleanNick.length < 2) {
      return { ok: false, error: 'Нік друга має містити щонайменше 2 символи.' };
    }
    if (prof.nick && cleanNick.toLowerCase() === prof.nick.toLowerCase()) {
      return { ok: false, error: 'Це ваш власний нікнейм.' };
    }
    const dup = prof.friends.find(function (f) { return f.nick.toLowerCase() === cleanNick.toLowerCase(); });
    if (dup) {
      return { ok: false, error: 'Друг із ніком «' + cleanNick + '» уже у списку.' };
    }

    const palette = (DATA.BRAND_COLORS || []).map(function (c) { return c.hex; });
    const color = palette.length ? palette[Math.floor(Math.random() * palette.length)] : '#2563eb';
    const countries = (DATA.WORLD_COUNTRY_PRESETS || []).map(function (c) { return c.name; });
    const country = countries.length ? countries[Math.floor(Math.random() * countries.length)] : 'Україна';
    const baseFans = state ? Math.max(40, Math.round(state.fans * (0.7 + Math.random() * 0.6))) : 80;
    const baseSold = state ? Math.max(0, Math.round((state.totalPhonesSold || 100) * (0.6 + Math.random() * 0.7))) : 120;
    const baseCash = state ? Math.max(15000, Math.round(state.cash * (0.75 + Math.random() * 0.5))) : 28000;

    const friendObj = {
      id: 'fr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      nick: cleanNick,
      tag: String(1000 + Math.floor(Math.random() * 9000)),
      company: (cleanNick + ' Tech').slice(0, 32),
      country: country,
      color: color,
      year: state ? state.year : 2015,
      cash: baseCash,
      fans: baseFans,
      sold: baseSold,
      rep: state ? Math.max(15, Math.min(95, state.reputation + Math.round((Math.random() - 0.5) * 14))) : 22,
      bestModel: cleanNick.split(' ')[0] + ' One',
      source: 'nick',
      friendship: 1,
      lastCollabWeek: -10
    };
    prof.friends.unshift(friendObj);
    savePlayerProfile(prof);
    emit('toast', { text: 'Друга додано: ' + friendObj.nick + '!', type: 'success' });
    emit('stateChange', state);
    return { ok: true, friend: friendObj };
  }

  function removeFriend(friendId) {
    const prof = loadPlayerProfile();
    const idx = prof.friends.findIndex(function (f) { return f.id === friendId; });
    if (idx === -1) return { ok: false, error: 'Друга не знайдено.' };
    const removed = prof.friends.splice(idx, 1)[0];
    savePlayerProfile(prof);
    emit('toast', { text: 'Видалено зі списку друзів: ' + removed.nick, type: 'info' });
    emit('stateChange', state);
    return { ok: true };
  }

  function collaborateWithFriend(friendId) {
    if (!state) return { ok: false, error: 'Спочатку почніть або завантажте гру.' };
    const prof = loadPlayerProfile();
    const friend = prof.friends.find(function (f) { return f.id === friendId; });
    if (!friend) return { ok: false, error: 'Друга не знайдено.' };
    const lastW = typeof friend.lastCollabWeek === 'number' ? friend.lastCollabWeek : -10;
    const diff = state.totalWeeks - lastW;
    if (diff < 8) {
      return { ok: false, error: 'Колаборація з ' + friend.nick + ' буде доступна через ' + (8 - diff) + ' тиж.' };
    }
    if (state.cash < 2000) {
      return { ok: false, error: 'Потрібно $2,000 для спільної кампанії.' };
    }

    state.cash -= 2000;
    state.fans += 25;
    state.reputation = Math.min(100, state.reputation + 2);
    for (let i = 0; i < state.phones.length; i++) {
      if (state.phones[i].active) state.phones[i].hype += 10;
    }

    friend.friendship = (friend.friendship || 1) + 1;
    friend.lastCollabWeek = state.totalWeeks;
    friend.fans = (friend.fans || 0) + 25;
    savePlayerProfile(prof);

    addNews(state.companyName + ' та ' + friend.nick + ' (' + friend.company + ') оголосили про колаборацію!', {
      category: 'company',
      outlet: 'TechUA',
      body: 'Партнерська промо-кампанія об’єднала фан-бази обох брендів.',
      impact: '+25 фанатів • +10 хайпу • +2 реп.'
    });
    saveGame(true);
    emit('toast', { text: 'Колаборація з ' + friend.nick + '! +25 фанатів і +10 хайпу.', type: 'success' });
    emit('stateChange', state);
    return { ok: true };
  }

  function giftFriend(friendId) {
    if (!state) return { ok: false, error: 'Спочатку почніть або завантажте гру.' };
    const prof = loadPlayerProfile();
    const friend = prof.friends.find(function (f) { return f.id === friendId; });
    if (!friend) return { ok: false, error: 'Друга не знайдено.' };
    if (state.cash < 1000) {
      return { ok: false, error: 'Потрібно $1,000 для подарунка другу.' };
    }

    state.cash -= 1000;
    state.reputation = Math.min(100, state.reputation + 1);
    friend.friendship = (friend.friendship || 1) + 1;
    friend.cash = (friend.cash || 0) + 1000;
    savePlayerProfile(prof);
    saveGame(true);
    emit('toast', { text: 'Надіслано $1,000 другу ' + friend.nick + '! (+1 репутація)', type: 'success' });
    emit('stateChange', state);
    return { ok: true };
  }

  function growFriendsMonthly() {
    const prof = loadPlayerProfile();
    if (!prof.friends || prof.friends.length === 0 || !state) return;
    let changed = false;
    for (let i = 0; i < prof.friends.length; i++) {
      const f = prof.friends[i];
      if (f.source === 'nick') {
        f.sold = (f.sold || 0) + Math.round(30 + Math.random() * 90);
        f.fans = (f.fans || 50) + Math.round(5 + Math.random() * 20);
        f.cash = (f.cash || 20000) + Math.round(600 + Math.random() * 3500);
        f.year = state.year;
        changed = true;
      }
    }
    if (changed) savePlayerProfile(prof);
  }

  const listeners = {
    stateChange: [],
    weekTick: [],
    projectReady: [],
    eventTrigger: [],
    particle: [],
    toast: [],
    bankruptcy: []
  };

  function emit(eventName, payload) {
    const list = listeners[eventName] || [];
    for (let i = 0; i < list.length; i++) {
      list[i](payload);
    }
  }

  function on(eventName, fn) {
    if (listeners[eventName]) {
      listeners[eventName].push(fn);
    }
  }

  function findById(list, id) {
    for (let i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function getAllComponents(cat) {
    const base = DATA.COMPONENTS[cat] || [];
    const custom = (state && state.customComponents && state.customComponents[cat]) || [];
    return base.concat(custom);
  }

  function getComponent(cat, id) {
    return findById(getAllComponents(cat), id);
  }

  function getDefaultUnlockedComponents() {
    const res = {};
    const cats = Object.keys(DATA.COMPONENTS);
    for (let i = 0; i < cats.length; i++) {
      const cat = cats[i];
      res[cat] = DATA.COMPONENTS[cat]
        .filter(function (c) { return c.unlockedByDefault; })
        .map(function (c) { return c.id; });
    }
    return res;
  }

  function getDefaultUnlockedFeatures() {
    return DATA.FEATURES
      .filter(function (f) { return f.unlockedByDefault; })
      .map(function (f) { return f.id; });
  }

  function randomRange(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function generateCandidates(officeTier) {
    const roles = Object.keys(DATA.EMPLOYEE_ROLES);
    const hairColors = ['#1e293b', '#451a03', '#78350f', '#92400e', '#475569'];
    const result = [];
    const count = 4;
    for (let i = 0; i < count; i++) {
      const roleKey = roles[i % roles.length];
      const roleMeta = DATA.EMPLOYEE_ROLES[roleKey];
      const fName = DATA.UKRAINIAN_NAMES.first[Math.floor(Math.random() * DATA.UKRAINIAN_NAMES.first.length)];
      const lName = DATA.UKRAINIAN_NAMES.last[Math.floor(Math.random() * DATA.UKRAINIAN_NAMES.last.length)];
      const skillBonus = officeTier * 8;
      const stats = {
        design: roleKey === 'designer' ? randomRange(45, 78) + skillBonus : randomRange(15, 38),
        tech: roleKey === 'engineer' ? randomRange(48, 82) + skillBonus : randomRange(15, 38),
        marketing: roleKey === 'marketer' ? randomRange(45, 80) + skillBonus : randomRange(10, 30),
        research: roleKey === 'researcher' ? randomRange(48, 85) + skillBonus : randomRange(10, 28),
        speed: randomRange(10, 30) + skillBonus
      };
      const avgMain = Math.max(stats.design, stats.tech, stats.marketing, stats.research);
      const salary = Math.round((roleMeta.salaryRange[0] + (avgMain / 100) * (roleMeta.salaryRange[1] - roleMeta.salaryRange[0])) / 50) * 50;
      const hireCost = Math.round((roleMeta.hireCostBase + avgMain * 18) / 100) * 100;

      result.push({
        id: 'cand_' + Date.now() + '_' + i + '_' + Math.floor(Math.random() * 9999),
        name: fName + ' ' + lName,
        role: roleKey,
        stats: stats,
        salary: salary,
        hireCost: hireCost,
        hairColor: hairColors[Math.floor(Math.random() * hairColors.length)]
      });
    }
    return result;
  }

  function getDefaultLogo(brandColor) {
    const preset = (DATA.LOGO_PRESETS && DATA.LOGO_PRESETS[0]) || {
      id: 'preset_spark',
      name: 'Іскра',
      kind: 'vector',
      shape: 'rounded',
      bgColor: '#2563eb',
      fgColor: '#ffffff',
      icon: 'spark',
      text: ''
    };
    const copy = JSON.parse(JSON.stringify(preset));
    if (brandColor) copy.bgColor = brandColor;
    return copy;
  }

  function getDefaultBox(brandColor) {
    return {
      name: 'Класична',
      style: 'minimal',
      cover: 'phone',
      color: '#f8fafc',
      accentColor: brandColor || '#2563eb',
      extras: ['cable']
    };
  }

  function calcBoxEconomics(boxConfig, segmentId) {
    const box = boxConfig || getDefaultBox();
    const styleObj = findById(DATA.BOX_STYLES || [], box.style) || { baseCost: 3, ratingBonus: 0.1, hypeBonus: 2 };
    let unitCost = styleObj.baseCost;
    let ratingBonus = styleObj.ratingBonus;
    let hypeBonus = styleObj.hypeBonus;
    let fanBonusPct = 0;

    const extras = box.extras || [];
    for (let i = 0; i < extras.length; i++) {
      const ex = findById(DATA.BOX_EXTRAS || [], extras[i]);
      if (ex) {
        unitCost += ex.unitCost;
        ratingBonus += ex.ratingBonus;
        hypeBonus += ex.hypeBonus;
        fanBonusPct += ex.fanBonus;
      }
    }

    // Segment packaging synergy
    if (box.style === 'luxury' && segmentId === 'flagship') {
      ratingBonus += 0.15;
      hypeBonus += 4;
    } else if (box.style === 'eco' && (segmentId === 'budget' || segmentId === 'midrange')) {
      ratingBonus += 0.1;
      fanBonusPct += 5;
    } else if (box.style === 'gaming' && segmentId === 'gaming') {
      ratingBonus += 0.15;
      hypeBonus += 5;
    }

    return {
      unitCost: unitCost,
      ratingBonus: Math.min(0.85, Math.round(ratingBonus * 100) / 100),
      hypeBonus: hypeBonus,
      fanBonusPct: fanBonusPct
    };
  }

  function getDeviceType(id) {
    return findById(DATA.DEVICE_TYPES || [], id) || (DATA.DEVICE_TYPES && DATA.DEVICE_TYPES[0]) || {
      id: 'phone', name: 'Смартфон', icon: '📱', unitCostMult: 1, priceMult: 1, devCostMult: 1, devWeeksMult: 1, demandMult: 1, hasCameraLayout: true
    };
  }

  function createInitialState(companyName, brandColor, logoObj, hqCountry) {
    const cleanCompany = String(companyName == null ? '' : companyName).trim().slice(0, 32) || 'NovaPhone';
    const cleanCountry = String(hqCountry == null ? '' : hqCountry).trim().slice(0, 32) || 'Україна';
    const presetMatch = (DATA.WORLD_COUNTRY_PRESETS || []).find(function (p) {
      return p.name.toLowerCase() === cleanCountry.toLowerCase();
    });
    const hqCoords = presetMatch ? { x: presetMatch.x, y: presetMatch.y } : { x: 0.565, y: 0.295 };
    const initialLogo = logoObj ? JSON.parse(JSON.stringify(logoObj)) : getDefaultLogo(brandColor);
    const customLogos = initialLogo && initialLogo.isCustom ? [JSON.parse(JSON.stringify(initialLogo))] : [];
    return {
      version: 1,
      started: true,
      companyName: cleanCompany,
      hqCountry: cleanCountry,
      hqCoords: hqCoords,
      worldOffices: [],
      brandColor: brandColor || initialLogo.bgColor || '#2563eb',
      logo: initialLogo,
      customLogos: customLogos,
      customBoxes: [],
      unlockedDeviceTypes: ['phone'],
      stores: [],
      alliance: null,
      cash: 25000,
      debt: 0,
      rp: 10,
      fans: 50,
      reputation: 15,
      officeTier: 0,
      year: 2015,
      week: 1,
      totalWeeks: 0,
      speed: 1,
      paused: false,
      bankrupt: false,
      unlockedComponents: getDefaultUnlockedComponents(),
      customComponents: { screen: [], camera: [], battery: [], body: [], cpu: [] },
      unlockedFeatures: getDefaultUnlockedFeatures(),
      employees: [],
      candidates: generateCandidates(0),
      activeProject: null,
      pendingRelease: null,
      pendingEvent: null,
      phones: [],
      competitors: DATA.COMPETITORS.map(function (c) {
        return {
          id: c.id,
          name: c.name,
          color: c.color,
          strength: c.baseShare,
          lastModel: c.prefixes[0] + ' 1'
        };
      }),
      currentTrend: {
        trendId: 'balanced',
        weeksLeft: 10
      },
      history: [
        { label: '2015 Т1', cash: 25000, netProfit: 0, revenue: 0, expenses: 0 }
      ],
      news: [
        {
          id: 'n_init',
          year: 2015,
          week: 1,
          category: 'company',
          outlet: 'БізнесВісник',
          headline: 'Засновано нову технокомпанію ' + cleanCompany + '!',
          body: 'Стартап із країни ' + cleanCountry + ' планує вийти на світовий ринок смартфонів та електроніки.',
          impact: 'Старт бізнесу',
          read: false
        }
      ],
      unreadNewsCount: 1,
      lastPrWeek: -10,
      lastWeeklyNet: 0,
      lastWeeklyRevenue: 0,
      lastWeeklyExpenses: 300,
      nextEventInWeeks: 5,
      totalPhonesSold: 0,
      totalRevenueAllTime: 0
    };
  }

  function getExpectedTech(s) {
    const st = s || state;
    const yearsPassed = (st.year - 2015) + (st.week - 1) / 52;
    return Math.min(95, 22 + yearsPassed * 9.5);
  }

  function calcConfigEconomics(config) {
    const seg = findById(DATA.SEGMENTS, config.segmentId) || DATA.SEGMENTS[0];
    const devType = getDeviceType(config.deviceType);
    const body = getComponent('body', config.bodyId) || DATA.COMPONENTS.body[0];
    const screen = getComponent('screen', config.screenId) || DATA.COMPONENTS.screen[0];
    const cpu = getComponent('cpu', config.cpuId) || DATA.COMPONENTS.cpu[0];
    const camera = getComponent('camera', config.cameraId) || DATA.COMPONENTS.camera[0];
    const battery = getComponent('battery', config.batteryId) || DATA.COMPONENTS.battery[0];
    const marketing = findById(DATA.MARKETING_CAMPAIGNS, config.marketingId) || DATA.MARKETING_CAMPAIGNS[0];

    let unitCost = body.unitCost + screen.unitCost + cpu.unitCost + camera.unitCost + battery.unitCost;
    let devCost = body.devCost + screen.devCost + cpu.devCost + camera.devCost + battery.devCost;
    let baseWeeks = body.devWeeks + screen.devWeeks + cpu.devWeeks + camera.devWeeks + battery.devWeeks;

    const featIds = config.featureIds || [];
    for (let i = 0; i < featIds.length; i++) {
      const f = findById(DATA.FEATURES, featIds[i]);
      if (f) {
        unitCost += f.unitCost;
        devCost += f.devCost;
        baseWeeks += 0.25;
      }
    }

    unitCost = Math.round(unitCost * (devType.unitCostMult || 1));
    const allyBonus = getAllianceBonuses();
    if (allyBonus.unitCostDiscountPct > 0) {
      unitCost = Math.max(10, Math.round(unitCost * (1 - allyBonus.unitCostDiscountPct / 100)));
    }
    devCost = Math.round((devCost * (seg.devCostMult || 1) * (devType.devCostMult || 1)) / 50) * 50;
    baseWeeks = baseWeeks * (seg.devWeeksMult || 1) * (devType.devWeeksMult || 1);

    const boxEcon = calcBoxEconomics(config.box, config.segmentId);
    unitCost += boxEcon.unitCost;

    devCost += marketing.cost;
    const staffFactor = getTeamDevSpeed();
    const estWeeks = Math.max(2, Math.round(baseWeeks / staffFactor));

    return {
      unitCost: unitCost,
      devCost: devCost,
      baseWork: baseWeeks * 10,
      estWeeks: estWeeks
    };
  }

  function getWorldOfficesSummary() {
    const empty = { count: 0, extraStaff: 0, salesBoostPct: 0, rpBonus: 0, devSpeedBonus: 0, weeklyRent: 0 };
    if (!state || !state.worldOffices || state.worldOffices.length === 0) return empty;
    const types = DATA.WORLD_OFFICE_TYPES || [];
    let count = 0;
    let extraStaff = 0;
    let salesBoostPct = 0;
    let rpBonus = 0;
    let devSpeedBonus = 0;
    let weeklyRent = 0;
    for (let i = 0; i < state.worldOffices.length; i++) {
      const entry = state.worldOffices[i];
      const def = findById(types, entry.typeId) || types[0];
      if (!def) continue;
      count += 1;
      extraStaff += def.extraStaff || 0;
      salesBoostPct += def.salesBoostPct || 0;
      rpBonus += def.rpBonus || 0;
      devSpeedBonus += def.devSpeedBonus || 0;
      weeklyRent += def.weeklyRent || 0;
    }
    return {
      count: count,
      extraStaff: extraStaff,
      salesBoostPct: salesBoostPct,
      rpBonus: Math.round(rpBonus * 10) / 10,
      devSpeedBonus: Math.round(devSpeedBonus * 100) / 100,
      weeklyRent: weeklyRent
    };
  }

  function getMaxStaff() {
    if (!state) return 2;
    const office = DATA.OFFICE_TIERS[state.officeTier] || DATA.OFFICE_TIERS[0];
    return office.maxStaff + getWorldOfficesSummary().extraStaff;
  }

  function getTeamDevSpeed() {
    if (!state) return 1.0;
    let speed = 1.0 + getWorldOfficesSummary().devSpeedBonus;
    for (let i = 0; i < state.employees.length; i++) {
      const emp = state.employees[i];
      speed += 0.22 + (emp.stats.speed || 15) / 140;
      if (emp.role === 'engineer') speed += 0.14;
    }
    return speed;
  }

  function getAllianceBonuses() {
    if (!state || !state.alliance) {
      return { rpBonus: 0, salesBoostPct: 0, unitCostDiscountPct: 0 };
    }
    const ally = state.alliance;
    const lvl = Math.max(1, Math.min(5, ally.level || 1));
    const lvlMult = 1 + (lvl - 1) * 0.25;
    const membersCount = (ally.members || []).length;
    let rpBonus = 0;
    let salesBoostPct = lvl * 2;
    let unitCostDiscountPct = 0;

    if (ally.focus === 'rd') {
      rpBonus = Math.round((2 + membersCount * 0.8) * lvlMult * 10) / 10;
    } else if (ally.focus === 'sales') {
      salesBoostPct += Math.round((8 + membersCount * 4) * lvlMult);
    } else if (ally.focus === 'supply') {
      unitCostDiscountPct = Math.min(25, Math.round((8 + membersCount * 2) * lvlMult));
    }

    return {
      rpBonus: rpBonus,
      salesBoostPct: salesBoostPct,
      unitCostDiscountPct: unitCostDiscountPct
    };
  }

  function getRpPerWeek() {
    if (!state) return 1.5;
    let rpGain = 1.5 + getWorldOfficesSummary().rpBonus + getAllianceBonuses().rpBonus;
    for (let i = 0; i < state.employees.length; i++) {
      const emp = state.employees[i];
      if (emp.role === 'researcher') {
        rpGain += 2.2 + (emp.stats.research || 30) / 22;
      } else {
        rpGain += 0.35;
      }
    }
    return rpGain;
  }

  function getMarketingBonus() {
    if (!state) return 1.0;
    let marketingBonus = 1.0;
    for (let i = 0; i < state.employees.length; i++) {
      const emp = state.employees[i];
      if (emp.role === 'marketer') {
        marketingBonus += 0.14 + (emp.stats.marketing || 30) / 220;
      }
    }
    return marketingBonus;
  }

  function getStoreLevelScale(level) {
    if (level >= 3) return { bonus: 1.95, upkeep: 1.75 };
    if (level === 2) return { bonus: 1.45, upkeep: 1.35 };
    return { bonus: 1, upkeep: 1 };
  }

  function getStoreUpgradeCost(storeDef, currentLevel) {
    if (!storeDef) return null;
    if (currentLevel === 1) return Math.round(storeDef.openCost * 0.75);
    if (currentLevel === 2) return Math.round(storeDef.openCost * 1.4);
    return null;
  }

  function getStoresSummary() {
    const empty = { count: 0, totalLevels: 0, salesBoostPct: 0, marginBonus: 0, weeklyFans: 0, weeklyUpkeep: 0 };
    if (!state || !state.stores || state.stores.length === 0) return empty;
    const list = DATA.OFFICIAL_STORES || [];
    let count = 0;
    let totalLevels = 0;
    let salesBoostPct = 0;
    let marginBonus = 0;
    let weeklyFans = 0;
    let weeklyUpkeep = 0;
    for (let i = 0; i < state.stores.length; i++) {
      const entry = state.stores[i];
      const def = findById(list, entry.id);
      if (!def) continue;
      const lvl = Math.max(1, Math.min(3, entry.level || 1));
      const scale = getStoreLevelScale(lvl);
      count += 1;
      totalLevels += lvl;
      salesBoostPct += Math.round(def.salesBoostPct * scale.bonus);
      marginBonus += Math.round(def.marginBonus * scale.bonus);
      weeklyFans += Math.round(def.weeklyFans * scale.bonus);
      weeklyUpkeep += Math.round(def.weeklyUpkeep * scale.upkeep);
    }
    return {
      count: count,
      totalLevels: totalLevels,
      salesBoostPct: salesBoostPct,
      marginBonus: marginBonus,
      weeklyFans: weeklyFans,
      weeklyUpkeep: weeklyUpkeep
    };
  }

  function getWeeklyExpenses() {
    if (!state) return { rent: 0, salaries: 0, stores: 0, worldOffices: 0, interest: 0, total: 0 };
    const office = DATA.OFFICE_TIERS[state.officeTier] || DATA.OFFICE_TIERS[0];
    let salaries = 0;
    for (let i = 0; i < state.employees.length; i++) {
      salaries += state.employees[i].salary;
    }
    const storeStats = getStoresSummary();
    const woStats = getWorldOfficesSummary();
    const interest = state.debt > 0 ? Math.round(state.debt * 0.03) : 0;
    return {
      rent: office.weeklyRent,
      salaries: salaries,
      stores: storeStats.weeklyUpkeep,
      worldOffices: woStats.weeklyRent,
      interest: interest,
      total: office.weeklyRent + salaries + storeStats.weeklyUpkeep + woStats.weeklyRent + interest
    };
  }

  function getWeeklyStats() {
    if (!state) {
      return {
        revenue: 0,
        expenses: { rent: 0, salaries: 0, stores: 0, worldOffices: 0, interest: 0, total: 0 },
        netProfit: 0,
        rpPerWeek: 1.5,
        devSpeed: 1.0,
        expectedTech: 22,
        totalPhonesSold: 0,
        totalRevenueAllTime: 0
      };
    }
    return {
      revenue: state.lastWeeklyRevenue || 0,
      expenses: getWeeklyExpenses(),
      netProfit: state.lastWeeklyNet || 0,
      rpPerWeek: Math.round(getRpPerWeek() * 10) / 10,
      devSpeed: Math.round(getTeamDevSpeed() * 10) / 10,
      expectedTech: Math.round(getExpectedTech(state)),
      totalPhonesSold: state.totalPhonesSold || 0,
      totalRevenueAllTime: state.totalRevenueAllTime || 0
    };
  }

  function getMarketShares() {
    if (!state) return [];
    let playerSalesScore = 0;
    for (let i = 0; i < state.phones.length; i++) {
      const p = state.phones[i];
      if (p.active) {
        playerSalesScore += p.lastWeekUnits;
      }
    }
    // Also factor slight brand inertia from fans
    playerSalesScore += Math.min(80, state.fans * 0.04);

    // Market total baseline ~1600 units/week equivalent
    const totalCompStrength = state.competitors.reduce(function (sum, c) { return sum + c.strength; }, 0);
    const playerShare = Math.min(62, (playerSalesScore / (playerSalesScore + 1200)) * 100);
    const remaining = Math.max(0, 100 - playerShare);

    const list = [
      {
        id: 'player',
        name: state.companyName,
        color: state.brandColor,
        share: playerShare,
        isPlayer: true
      }
    ];

    for (let i = 0; i < state.competitors.length; i++) {
      const c = state.competitors[i];
      list.push({
        id: c.id,
        name: c.name,
        color: c.color,
        share: (c.strength / totalCompStrength) * remaining,
        isPlayer: false
      });
    }
    list.sort(function (a, b) { return b.share - a.share; });
    return list;
  }

  function getPlayerMarketSharePct() {
    const shares = getMarketShares();
    const p = shares.find(function (s) { return s.isPlayer; });
    return p ? p.share : 0;
  }

  function computeHardwareBreakdown(cfg) {
    const seg = findById(DATA.SEGMENTS, cfg.segmentId) || DATA.SEGMENTS[0];
    const devType = getDeviceType(cfg.deviceType);
    const body = getComponent('body', cfg.bodyId) || DATA.COMPONENTS.body[0];
    const screen = getComponent('screen', cfg.screenId) || DATA.COMPONENTS.screen[0];
    const cpu = getComponent('cpu', cfg.cpuId) || DATA.COMPONENTS.cpu[0];
    const camera = getComponent('camera', cfg.cameraId) || DATA.COMPONENTS.camera[0];
    const battery = getComponent('battery', cfg.batteryId) || DATA.COMPONENTS.battery[0];

    let featScore = 10;
    const featIds = cfg.featureIds || [];
    for (let i = 0; i < featIds.length; i++) {
      const f = findById(DATA.FEATURES, featIds[i]);
      if (f) featScore += f.score;
    }
    featScore = Math.min(100, featScore);

    const expected = getExpectedTech(state);
    const segmentExpected = Math.min(98, Math.round(expected * (seg.techMult || 1)));
    function relScore(raw) {
      const ratio = raw / Math.max(16, segmentExpected);
      return Math.max(2.0, Math.min(10.0, 7.6 * Math.pow(ratio, 0.72)));
    }

    const weightedRel =
      relScore(cpu.score) * seg.weights.cpu +
      relScore(camera.score) * seg.weights.camera +
      relScore(screen.score) * seg.weights.screen +
      relScore(battery.score) * seg.weights.battery +
      relScore(body.score) * seg.weights.design +
      relScore(featScore) * seg.weights.features;

    const hardwareScore = Math.round(
      cpu.score * seg.weights.cpu +
      camera.score * seg.weights.camera +
      screen.score * seg.weights.screen +
      battery.score * seg.weights.battery +
      body.score * seg.weights.design +
      featScore * seg.weights.features
    );

    const priceMultType = devType.priceMult || 1;
    const effMin = Math.round((seg.idealPriceMin * priceMultType) / 10) * 10;
    const effMax = Math.round((seg.idealPriceMax * priceMultType) / 10) * 10;
    let priceMod = 0.2;
    const midIdeal = (effMin + effMax) / 2;
    if (cfg.retailPrice <= effMax && cfg.retailPrice >= effMin) {
      priceMod = 0.45;
    } else if (cfg.retailPrice < effMin) {
      priceMod = 0.65;
    } else {
      const overRatio = (cfg.retailPrice - effMax) / Math.max(100, midIdeal);
      priceMod = Math.max(-2.6, -overRatio * 2.2);
    }

    const boxEcon = calcBoxEconomics(cfg.box, cfg.segmentId);

    return {
      seg: seg,
      devType: devType,
      effMin: effMin,
      effMax: effMax,
      body: body,
      screen: screen,
      cpu: cpu,
      camera: camera,
      battery: battery,
      featScore: featScore,
      expectedTech: expected,
      segmentExpected: segmentExpected,
      weightedRel: weightedRel + boxEcon.ratingBonus,
      hardwareScore: hardwareScore,
      priceMod: priceMod,
      boxEcon: boxEcon
    };
  }

  function computePriceElasticity(retailPrice, seg, priceMultType) {
    const mult = priceMultType || 1;
    const effMin = seg.idealPriceMin * mult;
    const effMax = seg.idealPriceMax * mult;
    const midPrice = (effMin + effMax) / 2;
    if (retailPrice <= effMax) {
      return 1.0 + Math.max(-0.2, (midPrice - retailPrice) / (midPrice * 1.4));
    }
    const over = (retailPrice - effMax) / Math.max(80, midPrice);
    return Math.max(0.08, 1.0 - over * 1.15);
  }

  function estimateProjectPreview(cfg) {
    const econ = calcConfigEconomics(cfg);
    const hw = computeHardwareBreakdown(cfg);
    const estPolish = Math.min(1.4, (24 + state.employees.length * 10) / 90);
    const baseScore = hw.weightedRel + estPolish + hw.priceMod;
    const estRatingMin = Math.max(1.5, Math.min(9.9, Math.round((baseScore - 0.35) * 10) / 10));
    const estRatingMax = Math.max(estRatingMin, Math.min(9.9, Math.round((baseScore + 0.35) * 10) / 10));

    const trendObj = findById(DATA.TRENDS, state.currentTrend.trendId) || DATA.TRENDS[0];
    const trendMult = (trendObj.boosts && trendObj.boosts[hw.seg.id]) || 1.0;
    const mkt = findById(DATA.MARKETING_CAMPAIGNS, cfg.marketingId) || DATA.MARKETING_CAMPAIGNS[0];
    const estRatingMid = (estRatingMin + estRatingMax) / 2;
    const ratingFactor = Math.pow(Math.max(1.5, estRatingMid) / 7.0, 2.15);
    const fanFactor = 1 + Math.min(3.5, state.fans / 650);
    const repFactor = 0.85 + (state.reputation / 100) * 0.45;
    const hypeFactor = 1 + (mkt.hype + estRatingMid * 4) / 100;
    const priceMult = computePriceElasticity(cfg.retailPrice, hw.seg, hw.devType.priceMult);
    const mktTeamBonus = getMarketingBonus();
    const storeStats = getStoresSummary();
    const woStats = getWorldOfficesSummary();
    const allyStats = getAllianceBonuses();
    const totalRetailSalesMult = 1 + (storeStats.salesBoostPct + woStats.salesBoostPct + allyStats.salesBoostPct) / 100;

    const baseFirstWeek =
      hw.seg.baseDemand * (hw.devType.demandMult || 1) * 0.35 * ratingFactor * 1.35 * trendMult *
      priceMult * fanFactor * repFactor * hypeFactor * mktTeamBonus * totalRetailSalesMult;

    const estFirstWeekUnitsMin = Math.max(0, Math.round(baseFirstWeek * 0.9));
    const estFirstWeekUnitsMax = Math.max(estFirstWeekUnitsMin, Math.round(baseFirstWeek * 1.1));
    const margin = cfg.retailPrice - econ.unitCost + storeStats.marginBonus;
    const breakEvenUnits = margin > 0 ? Math.ceil(econ.devCost / margin) : null;

    return {
      econ: econ,
      margin: margin,
      breakEvenUnits: breakEvenUnits,
      effMin: hw.effMin,
      effMax: hw.effMax,
      hardwareScore: hw.hardwareScore,
      expectedTech: Math.round(hw.expectedTech),
      segmentExpected: hw.segmentExpected,
      keyStats: hw.seg.keyStats || [],
      estRatingMin: estRatingMin,
      estRatingMax: estRatingMax,
      estFirstWeekUnitsMin: estFirstWeekUnitsMin,
      estFirstWeekUnitsMax: estFirstWeekUnitsMax,
      estWeeklyProfitMin: estFirstWeekUnitsMin * margin,
      estWeeklyProfitMax: estFirstWeekUnitsMax * margin,
      stats: {
        cpu: hw.cpu.score,
        camera: hw.camera.score,
        screen: hw.screen.score,
        battery: hw.battery.score,
        body: hw.body.score,
        features: hw.featScore
      }
    };
  }

  function evaluateProject(proj) {
    const cfg = proj.config;
    const hw = computeHardwareBreakdown(cfg);
    const seg = hw.seg;

    // Team polish bonus
    const polishBonus = Math.min(1.4, (proj.designPts + proj.techPts) / 90);
    const bugPenalty = Math.min(1.8, proj.bugs * 0.25);

    const rawTotal = hw.weightedRel + polishBonus - bugPenalty + hw.priceMod;
    const finalScore = Math.max(1.5, Math.min(9.9, Math.round(rawTotal * 10) / 10));

    // Find strongest aspect for Ukrainian quotes
    const aspects = [
      { key: 'cpu', label: 'продуктивність процесора', val: hw.cpu.score },
      { key: 'camera', label: 'якість камери', val: hw.camera.score },
      { key: 'screen', label: 'дисплей', val: hw.screen.score },
      { key: 'battery', label: 'автономність', val: hw.battery.score },
      { key: 'body', label: 'матеріали корпусу', val: hw.body.score }
    ];
    aspects.sort(function (a, b) { return b.val - a.val; });
    const bestAspect = aspects[0].label;

    const reviews = DATA.CRITICS.map(function (criticName, idx) {
      const jitter = ((idx % 2 === 0 ? 1 : -1) * 0.3) + (Math.random() - 0.5) * 0.6;
      const cScore = Math.max(1.5, Math.min(10.0, Math.round((finalScore + jitter) * 10) / 10));
      let quote = '';
      if (cScore >= 8.5) {
        quote = 'Справжній хіт у сегменті «' + seg.name + '»! Особливо вражає ' + bestAspect + '.';
      } else if (cScore >= 7.0) {
        quote = 'Дуже гідний смартфон від ' + state.companyName + '. Гарний баланс і впевнена ' + bestAspect + '.';
      } else if (cScore >= 5.2) {
        quote = 'Непогана модель на щодень, але конкуренти вже пропонують сучасніші рішення.';
      } else {
        quote = 'Завищена ціна або застаріле залізо заважають цій моделі стати популярною.';
      }
      if (cfg.retailPrice > seg.idealPriceMax * 1.25) {
        quote = 'Технічно цікаво, проте ціна занадто висока для цього класу.';
      }
      return {
        critic: criticName,
        score: cScore,
        quote: quote
      };
    });

    return {
      score: finalScore,
      reviews: reviews
    };
  }

  function advanceOneWeek() {
    if (!state || !state.started || state.bankrupt || state.paused) return;
    if (state.pendingRelease || state.pendingEvent) return;

    state.totalWeeks += 1;
    state.week += 1;
    if (state.week > 52) {
      state.week = 1;
      state.year += 1;
      addNews('Настав ' + state.year + ' рік! Очікування покупців щодо технологій зросли.', {
        category: 'market',
        outlet: 'TechUA',
        body: 'Новий технологічний сезон вимагає потужніших процесорів, кращих екранів та свіжих рішень.'
      });
      emit('toast', { text: 'Вітаємо у ' + state.year + ' році! Покупці чекають на нові технології.', type: 'info' });
    }

    // 1. RP generation (Founder + Researchers)
    const rpGain = getRpPerWeek();
    const wholeRpBefore = Math.floor(state.rp);
    state.rp += rpGain;
    if (Math.floor(state.rp) > wholeRpBefore && state.totalWeeks % 2 === 0) {
      emit('particle', { text: '+' + Math.round(rpGain) + ' RP', color: '#7c3aed', kind: 'work' });
    }

    // 2. Active Project Progress
    if (state.activeProject) {
      const proj = state.activeProject;
      if (proj.progress < proj.totalWork) {
        let workGain = 10 * getTeamDevSpeed();
        proj.progress = Math.min(proj.totalWork, proj.progress + workGain);

        const ratio = proj.progress / proj.totalWork;
        if (ratio < 0.35) {
          proj.phase = 'Проєктування';
          let desAdd = 4 + Math.random() * 3;
          for (let i = 0; i < state.employees.length; i++) {
            desAdd += (state.employees[i].stats.design || 15) / 14;
          }
          proj.designPts += Math.round(desAdd);
          emit('particle', { text: '+Дизайн', color: '#d97706', kind: 'work' });
        } else if (ratio < 0.78) {
          proj.phase = 'Інженерія';
          let techAdd = 4 + Math.random() * 3;
          for (let i = 0; i < state.employees.length; i++) {
            techAdd += (state.employees[i].stats.tech || 15) / 14;
          }
          proj.techPts += Math.round(techAdd);
          if (Math.random() < 0.45) {
            proj.bugs += 1;
          }
          emit('particle', { text: '+Технології', color: '#2563eb', kind: 'work' });
        } else {
          proj.phase = 'Тестування';
          if (proj.bugs > 0) {
            const fixed = Math.min(proj.bugs, 1 + Math.floor(state.employees.length / 2));
            proj.bugs -= fixed;
            proj.fixedBugs += fixed;
            emit('particle', { text: 'Баг виправлено', color: '#16a34a', kind: 'work' });
          } else {
            proj.techPts += 2;
            proj.designPts += 2;
          }
        }

        if (proj.progress >= proj.totalWork) {
          proj.phase = 'Готово до релізу';
          const evalRes = evaluateProject(proj);
          state.pendingRelease = {
            project: proj,
            evaluation: evalRes
          };
          state.paused = true;
          emit('projectReady', state.pendingRelease);
        }
      }
    }

    // 3. Weekly Sales of Active Phones
    const marketingBonus = getMarketingBonus();
    const storeStats = getStoresSummary();
    const woStats = getWorldOfficesSummary();
    const allyStats = getAllianceBonuses();
    const storeSalesMult = 1 + (storeStats.salesBoostPct + woStats.salesBoostPct + allyStats.salesBoostPct) / 100;

    const trendObj = findById(DATA.TRENDS, state.currentTrend.trendId) || DATA.TRENDS[0];
    let weeklyRevenue = 0;
    let weeklyMarginProfit = 0;
    let weeklyUnitsTotal = 0;

    for (let i = 0; i < state.phones.length; i++) {
      const phone = state.phones[i];
      if (!phone.active) {
        phone.lastWeekUnits = 0;
        continue;
      }
      phone.weeksOnMarket += 1;
      const seg = findById(DATA.SEGMENTS, phone.config.segmentId) || DATA.SEGMENTS[0];
      const devType = getDeviceType(phone.config.deviceType);
      const trendMult = (trendObj.boosts && trendObj.boosts[seg.id]) || 1.0;

      // Lifecycle curve: strong weeks 1-5, steady 6-14, gradual decline 15-28
      let lifeMult = 1.0;
      if (phone.weeksOnMarket <= 2) lifeMult = 1.35;
      else if (phone.weeksOnMarket <= 6) lifeMult = 1.15;
      else if (phone.weeksOnMarket <= 14) lifeMult = 0.92;
      else if (phone.weeksOnMarket <= 22) lifeMult = 0.58;
      else if (phone.weeksOnMarket <= 30) lifeMult = 0.25;
      else lifeMult = 0.08;

      // Price elasticity
      const priceMult = computePriceElasticity(phone.retailPrice, seg, devType.priceMult);

      const ratingFactor = Math.pow(Math.max(1.5, phone.rating) / 7.0, 2.15);
      const fanFactor = 1 + Math.min(3.5, state.fans / 650);
      const repFactor = 0.85 + (state.reputation / 100) * 0.45;
      const hypeFactor = 1 + phone.hype / 100;
      const noise = 0.92 + Math.random() * 0.16;

      let units = Math.round(
        seg.baseDemand *
        (devType.demandMult || 1) *
        0.35 *
        ratingFactor *
        lifeMult *
        trendMult *
        priceMult *
        fanFactor *
        repFactor *
        hypeFactor *
        marketingBonus *
        storeSalesMult *
        noise
      );
      units = Math.max(0, units);

      const unitMargin = phone.retailPrice - phone.unitCost + storeStats.marginBonus;
      const rev = units * phone.retailPrice;
      const grossProfit = units * unitMargin;

      phone.lastWeekUnits = units;
      phone.totalUnits += units;
      phone.totalRevenue += rev;
      phone.totalProfit += grossProfit;
      phone.hype = Math.max(0, phone.hype * 0.86);

      weeklyRevenue += rev;
      weeklyMarginProfit += grossProfit;
      weeklyUnitsTotal += units;

      // Fans growth from satisfied buyers
      if (units > 0 && phone.rating >= 6.5) {
        const boxEcon = calcBoxEconomics(phone.config.box, phone.config.segmentId);
        const fanMult = 1 + (boxEcon.fanBonusPct || 0) / 100;
        state.fans += Math.round(units * ((phone.rating - 5.5) * 0.06) * fanMult);
      }
    }

    // Passive fan growth from official store foot traffic
    if (storeStats.weeklyFans > 0) {
      const hasActiveModel = state.phones.some(function (p) { return p.active; });
      state.fans += hasActiveModel ? storeStats.weeklyFans : Math.max(1, Math.round(storeStats.weeklyFans * 0.4));
    }

    if (weeklyMarginProfit > 0) {
      emit('particle', { text: '+$' + weeklyMarginProfit.toLocaleString('en-US'), color: '#16a34a', kind: 'money' });
    }

    state.totalPhonesSold += weeklyUnitsTotal;
    state.totalRevenueAllTime += weeklyRevenue;

    // 4. Expenses & Cash Update
    const exp = getWeeklyExpenses();
    const netProfit = weeklyMarginProfit - exp.total;
    state.cash += netProfit;
    state.lastWeeklyNet = netProfit;
    state.lastWeeklyRevenue = weeklyRevenue;
    state.lastWeeklyExpenses = exp.total;

    // 5. History snapshot
    const label = state.year + ' Т' + state.week;
    state.history.push({
      label: label,
      cash: Math.round(state.cash),
      netProfit: Math.round(netProfit),
      revenue: Math.round(weeklyRevenue),
      expenses: Math.round(exp.total)
    });
    if (state.history.length > 36) {
      state.history.shift();
    }

    // 6. Trends rotation
    state.currentTrend.weeksLeft -= 1;
    if (state.currentTrend.weeksLeft <= 0) {
      const nextTrend = DATA.TRENDS[Math.floor(Math.random() * DATA.TRENDS.length)];
      state.currentTrend = {
        trendId: nextTrend.id,
        weeksLeft: randomRange(10, 14)
      };
      addNews('Новий ринковий тренд: ' + nextTrend.name + '.', {
        category: 'market',
        outlet: 'GlobalTech Daily',
        body: nextTrend.desc || 'Покупці змінюють вподобання на ринку електроніки.'
      });
      emit('toast', { text: 'Тренд ринку змінився: ' + nextTrend.name, type: 'info' });
    }

    // 7. Competitors activity
    if (state.totalWeeks % 7 === 0) {
      const comp = state.competitors[Math.floor(Math.random() * state.competitors.length)];
      const meta = findById(DATA.COMPETITORS, comp.id);
      const pref = meta.prefixes[Math.floor(Math.random() * meta.prefixes.length)];
      const gen = (state.year - 2014) + Math.floor(Math.random() * 2);
      comp.lastModel = pref + ' ' + gen;
      comp.strength = Math.max(12, Math.min(40, comp.strength + (Math.random() - 0.45) * 3));
      addNews(comp.name + ' представила новий смартфон ' + comp.lastModel + '.', {
        category: 'competitor',
        outlet: 'GadgetReview',
        body: 'Конкурент оновив модельний ряд і намагається перехопити частину покупців.'
      });
    }

    // 7b. Periodic Dynamic Industry & Brand News
    if (state.totalWeeks % 3 === 0) {
      generateDynamicNews();
    }

    // 8. Refresh hiring candidates periodically
    if (state.totalWeeks % 6 === 0) {
      state.candidates = generateCandidates(state.officeTier);
    }

    // 9. Random Business Events
    state.nextEventInWeeks -= 1;
    if (state.nextEventInWeeks <= 0 && !state.pendingRelease) {
      state.nextEventInWeeks = randomRange(6, 10);
      const ev = DATA.EVENTS[Math.floor(Math.random() * DATA.EVENTS.length)];
      state.pendingEvent = ev;
      state.paused = true;
      emit('eventTrigger', ev);
    }

    // 10. Auto-save every 4 weeks + grow nick friends
    if (state.totalWeeks % 4 === 0) {
      growFriendsMonthly();
      saveGame(true);
    }

    // 10b. 2-Player Hotseat Turn Tracking
    if (coopSession && coopSession.active) {
      coopSession.weeksLeftInTurn = Math.max(0, (coopSession.weeksLeftInTurn || 1) - 1);
      coopSession.players[coopSession.activePlayerIdx].state = state;
      try { localStorage.setItem(COOP_KEY, JSON.stringify(coopSession)); } catch (e) {}
      if (coopSession.weeksLeftInTurn <= 0) {
        state.paused = true;
        emit('toast', { text: '⏳ Хід завершено! Натисніть «Передати хід» для наступного гравця.', type: 'info' });
      }
    }

    // 11. Bankruptcy check (below -$15,000)
    if (state.cash < -15000) {
      state.bankrupt = true;
      state.paused = true;
      emit('bankruptcy', state);
    }

    emit('weekTick', state);
    emit('stateChange', state);
  }

  function addNews(headline, opts) {
    if (!state) return;
    if (!state.news) state.news = [];
    const options = opts || {};
    const outlets = DATA.NEWS_OUTLETS || ['TechUA'];
    const outlet = options.outlet || outlets[Math.floor(Math.random() * outlets.length)];
    state.news.unshift({
      id: 'n_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      year: state.year,
      week: state.week,
      category: options.category || 'company',
      outlet: outlet,
      headline: String(headline),
      body: options.body || '',
      impact: options.impact || '',
      read: false
    });
    if (state.news.length > 50) state.news.pop();
    state.unreadNewsCount = (state.unreadNewsCount || 0) + 1;
  }

  function generateDynamicNews() {
    if (!state) return;
    const pool = DATA.INDUSTRY_NEWS_POOL || [];
    if (pool.length === 0) return;

    const activeModels = (state.phones || []).filter(function (p) { return p.active; });
    const hasStores = state.stores && state.stores.length > 0;
    const hasWorldOffices = state.worldOffices && state.worldOffices.length > 0;

    const eligible = pool.filter(function (tpl) {
      if (tpl.condition === 'hasActiveModel') return activeModels.length > 0;
      if (tpl.condition === 'hasStore') return hasStores;
      if (tpl.condition === 'hasWorldOffice') return hasWorldOffices;
      return true;
    });
    if (eligible.length === 0) return;

    const tpl = eligible[Math.floor(Math.random() * eligible.length)];
    const comp = state.competitors[Math.floor(Math.random() * state.competitors.length)];
    const activeModel = activeModels.length > 0 ? activeModels[Math.floor(Math.random() * activeModels.length)] : null;
    const openStoreEntry = hasStores ? state.stores[Math.floor(Math.random() * state.stores.length)] : null;
    const openStoreDef = openStoreEntry ? findById(DATA.OFFICIAL_STORES || [], openStoreEntry.id) : null;
    const woEntry = hasWorldOffices ? state.worldOffices[Math.floor(Math.random() * state.worldOffices.length)] : null;

    function fill(str) {
      return String(str || '')
        .replace(/\{\{company\}\}/g, state.companyName || 'NovaPhone')
        .replace(/\{\{hqCountry\}\}/g, state.hqCountry || 'Україна')
        .replace(/\{\{comp\}\}/g, comp ? comp.name : 'Pear')
        .replace(/\{\{compModel\}\}/g, comp ? comp.lastModel : 'Flagship')
        .replace(/\{\{model\}\}/g, activeModel ? activeModel.config.modelName : 'Smart X')
        .replace(/\{\{store\}\}/g, openStoreDef ? openStoreDef.name : 'Фірмовий магазин')
        .replace(/\{\{officeCountry\}\}/g, woEntry ? woEntry.country : (state.hqCountry || 'Україна'))
        .replace(/\{\{year\}\}/g, String(state.year));
    }

    if (tpl.effect) {
      if (tpl.effect.rp) state.rp += tpl.effect.rp;
      if (tpl.effect.fans) state.fans += tpl.effect.fans;
      if (tpl.effect.rep) state.reputation = Math.max(0, Math.min(100, state.reputation + tpl.effect.rep));
      if (tpl.effect.hype && activeModel) activeModel.hype += tpl.effect.hype;
      if (tpl.effect.compStrength && comp) {
        comp.strength = Math.max(10, Math.min(42, comp.strength + tpl.effect.compStrength));
      }
    }

    addNews(fill(tpl.headline), {
      category: tpl.category || 'market',
      body: fill(tpl.body),
      impact: tpl.impact || ''
    });
  }

  function markAllNewsRead() {
    if (!state) return;
    if (state.news) {
      for (let i = 0; i < state.news.length; i++) {
        if (typeof state.news[i] === 'object' && state.news[i]) {
          state.news[i].read = true;
        }
      }
    }
    state.unreadNewsCount = 0;
    saveGame(true);
    emit('stateChange', state);
  }

  function publishPressRelease(customHeadline) {
    if (!state) return { ok: false, error: 'Гра не запущена.' };
    const lastPr = typeof state.lastPrWeek === 'number' ? state.lastPrWeek : -10;
    const weeksSince = state.totalWeeks - lastPr;
    if (weeksSince < 6) {
      return { ok: false, error: 'Наступний прес-реліз доступний через ' + (6 - weeksSince) + ' тиж.' };
    }
    if (state.cash < 1500) {
      return { ok: false, error: 'Потрібно $1,500 для публікації прес-релізу.' };
    }

    state.cash -= 1500;
    state.lastPrWeek = state.totalWeeks;
    state.fans += 15;
    state.reputation = Math.min(100, state.reputation + 1);
    for (let i = 0; i < state.phones.length; i++) {
      if (state.phones[i].active) state.phones[i].hype += 12;
    }

    const cleanHeadline = String(customHeadline == null ? '' : customHeadline).trim().slice(0, 90) ||
      (state.companyName + ' анонсує нові амбітні продукти на ' + state.year + ' рік!');
    addNews(cleanHeadline, {
      category: 'company',
      outlet: 'Прес-центр ' + state.companyName,
      body: 'Офіційна заява компанії (' + (state.hqCountry || 'Україна') + ') підвищила інтерес покупців та медіа.',
      impact: '+15 фанатів • +12 хайпу • +1 реп.'
    });
    saveGame(true);
    emit('toast', { text: 'Опубліковано прес-реліз! +15 фанатів і +12 хайпу.', type: 'success' });
    emit('stateChange', state);
    return { ok: true };
  }

  function startLoop() {
    if (tickTimer) cancelAnimationFrame(tickTimer);
    lastFrameTs = performance.now();
    function loop(ts) {
      const dt = ts - lastFrameTs;
      lastFrameTs = ts;
      if (state && state.started && !state.paused && !state.bankrupt && !state.pendingRelease && !state.pendingEvent) {
        const msPerWeek = state.speed === 4 ? 450 : state.speed === 2 ? 900 : 1800;
        accumMs += dt;
        if (accumMs >= msPerWeek) {
          accumMs -= msPerWeek;
          advanceOneWeek();
        }
      } else {
        accumMs = 0;
      }
      tickTimer = requestAnimationFrame(loop);
    }
    tickTimer = requestAnimationFrame(loop);
  }

  function saveAssetsBackup(st) {
    if (!st) return;
    const stores = Array.isArray(st.stores) ? st.stores : [];
    const worldOffices = Array.isArray(st.worldOffices) ? st.worldOffices : [];
    const officeTier = typeof st.officeTier === 'number' ? st.officeTier : 0;
    if (stores.length === 0 && worldOffices.length === 0 && officeTier === 0) return;
    try {
      const snap = {
        companyName: st.companyName || 'NovaPhone',
        officeTier: officeTier,
        hqCountry: st.hqCountry || 'Україна',
        hqCoords: st.hqCoords || { x: 0.565, y: 0.295 },
        stores: JSON.parse(JSON.stringify(stores)),
        worldOffices: JSON.parse(JSON.stringify(worldOffices)),
        updatedAt: Date.now()
      };
      localStorage.setItem(ASSETS_KEY, JSON.stringify(snap));
    } catch (e) {}
  }

  function getSavedAssetsBackup() {
    try {
      const raw = localStorage.getItem(ASSETS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      return {
        companyName: parsed.companyName || '',
        officeTier: typeof parsed.officeTier === 'number' ? parsed.officeTier : 0,
        hqCountry: parsed.hqCountry || 'Україна',
        hqCoords: parsed.hqCoords || { x: 0.565, y: 0.295 },
        stores: Array.isArray(parsed.stores) ? parsed.stores : [],
        worldOffices: Array.isArray(parsed.worldOffices) ? parsed.worldOffices : []
      };
    } catch (e) {
      return null;
    }
  }

  function normalizeLoadedState(st) {
    if (!st || typeof st !== 'object') return st;
    if (!st.customComponents) {
      st.customComponents = { screen: [], camera: [], battery: [], body: [], cpu: [] };
    }
    if (!st.logo) {
      st.logo = getDefaultLogo(st.brandColor);
    }
    if (!st.customLogos) st.customLogos = [];
    if (!st.customBoxes) st.customBoxes = [];
    if (!st.unlockedDeviceTypes) st.unlockedDeviceTypes = ['phone'];
    if (!Array.isArray(st.stores)) st.stores = [];
    if (st.alliance === undefined) st.alliance = null;
    if (typeof st.officeTier !== 'number') st.officeTier = 0;
    if (!st.hqCountry) st.hqCountry = 'Україна';
    if (!st.hqCoords) st.hqCoords = { x: 0.565, y: 0.295 };
    if (!Array.isArray(st.worldOffices)) st.worldOffices = [];
    if (!st.news) {
      st.news = [];
    } else {
      st.news = st.news.map(function (item, idx) {
        if (item && typeof item === 'object' && item.headline) return item;
        return {
          id: 'n_leg_' + idx,
          year: st.year || 2015,
          week: st.week || 1,
          category: 'company',
          outlet: 'Преса',
          headline: String(item || ''),
          body: '',
          impact: '',
          read: true
        };
      });
    }
    if (typeof st.unreadNewsCount !== 'number') st.unreadNewsCount = 0;
    if (typeof st.lastPrWeek !== 'number') st.lastPrWeek = -10;
    return st;
  }

  // Public Actions
  function newGame(companyName, brandColor, logoObj, hqCountry, carryAssets) {
    let carry = null;
    if (carryAssets) {
      carry = getSavedAssetsBackup();
      if (!carry && state) {
        carry = {
          officeTier: state.officeTier || 0,
          hqCountry: state.hqCountry || 'Україна',
          hqCoords: state.hqCoords || { x: 0.565, y: 0.295 },
          stores: Array.isArray(state.stores) ? JSON.parse(JSON.stringify(state.stores)) : [],
          worldOffices: Array.isArray(state.worldOffices) ? JSON.parse(JSON.stringify(state.worldOffices)) : []
        };
      }
    }
    coopSession = null;
    try { localStorage.removeItem(COOP_KEY); } catch (e) {}
    state = createInitialState(companyName, brandColor, logoObj, hqCountry);
    if (carry) {
      if (carry.stores && carry.stores.length > 0) {
        state.stores = JSON.parse(JSON.stringify(carry.stores));
      }
      if (carry.worldOffices && carry.worldOffices.length > 0) {
        state.worldOffices = JSON.parse(JSON.stringify(carry.worldOffices));
      }
      if (typeof carry.officeTier === 'number' && carry.officeTier > 0) {
        state.officeTier = carry.officeTier;
        state.candidates = generateCandidates(state.officeTier);
      }
      if (!hqCountry && carry.hqCountry) {
        state.hqCountry = carry.hqCountry;
        state.hqCoords = carry.hqCoords || state.hqCoords;
      }
    }
    accumMs = 0;
    saveGame(true);
    startLoop();
    emit('stateChange', state);
  }

  function saveGame(silent) {
    if (!state) return false;
    try {
      if (coopSession && coopSession.active && Array.isArray(coopSession.players)) {
        coopSession.players[coopSession.activePlayerIdx].state = state;
        localStorage.setItem(COOP_KEY, JSON.stringify(coopSession));
        const p1State = coopSession.players[0] && coopSession.players[0].state ? coopSession.players[0].state : state;
        localStorage.setItem(SAVE_KEY, JSON.stringify(p1State));
      } else {
        localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      }
      saveAssetsBackup(state);
      if (!silent) {
        emit('toast', { text: 'Гру успішно збережено!', type: 'success' });
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function hasSave() {
    try {
      return !!(localStorage.getItem(SAVE_KEY) || localStorage.getItem(COOP_KEY));
    } catch (e) {
      return false;
    }
  }

  function getSaveSummary() {
    try {
      let parsed = null;
      let isCoop = false;
      const rawCoop = localStorage.getItem(COOP_KEY);
      if (rawCoop) {
        const c = JSON.parse(rawCoop);
        if (c && c.active && Array.isArray(c.players) && c.players[c.activePlayerIdx] && c.players[c.activePlayerIdx].state) {
          parsed = c.players[c.activePlayerIdx].state;
          isCoop = true;
        }
      }
      if (!parsed) {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return null;
        parsed = JSON.parse(raw);
      }
      const tierIdx = typeof parsed.officeTier === 'number' ? parsed.officeTier : 0;
      const officeMeta = DATA.OFFICE_TIERS[tierIdx] || DATA.OFFICE_TIERS[0];
      return {
        companyName: parsed.companyName,
        year: parsed.year,
        week: parsed.week,
        cash: parsed.cash,
        phonesCount: (parsed.phones || []).length,
        officeTier: tierIdx,
        officeName: officeMeta ? officeMeta.name : 'Офіс',
        hqCountry: parsed.hqCountry || 'Україна',
        storesCount: Array.isArray(parsed.stores) ? parsed.stores.length : 0,
        worldOfficesCount: Array.isArray(parsed.worldOffices) ? parsed.worldOffices.length : 0,
        isCoop: isCoop
      };
    } catch (e) {
      return null;
    }
  }

  function loadGame() {
    try {
      let loaded = false;
      const rawCoop = localStorage.getItem(COOP_KEY);
      if (rawCoop) {
        const parsedCoop = JSON.parse(rawCoop);
        if (parsedCoop && parsedCoop.active && Array.isArray(parsedCoop.players) && parsedCoop.players.length === 2) {
          parsedCoop.players.forEach(function (p) {
            if (p && p.state) p.state = normalizeLoadedState(p.state);
          });
          coopSession = parsedCoop;
          state = coopSession.players[coopSession.activePlayerIdx].state;
          loaded = !!state;
        }
      }
      if (!loaded) {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return false;
        coopSession = null;
        state = normalizeLoadedState(JSON.parse(raw));
        if (state.stores.length === 0 && state.worldOffices.length === 0) {
          const backup = getSavedAssetsBackup();
          if (backup && backup.companyName === state.companyName && (backup.stores.length > 0 || backup.worldOffices.length > 0)) {
            state.stores = JSON.parse(JSON.stringify(backup.stores));
            state.worldOffices = JSON.parse(JSON.stringify(backup.worldOffices));
            if (backup.officeTier > (state.officeTier || 0)) {
              state.officeTier = backup.officeTier;
            }
          }
        }
      }
      state.paused = false;
      accumMs = 0;
      startLoop();
      emit('stateChange', state);
      if (state.pendingRelease) emit('projectReady', state.pendingRelease);
      if (state.pendingEvent) emit('eventTrigger', state.pendingEvent);
      return true;
    } catch (e) {
      return false;
    }
  }

  function exportSaveJson() {
    try {
      const raw = state ? JSON.stringify(state, null, 2) : localStorage.getItem(SAVE_KEY);
      return raw || null;
    } catch (e) {
      return null;
    }
  }

  function importSaveJson(jsonStr) {
    try {
      const parsed = JSON.parse(jsonStr);
      if (!parsed || typeof parsed.companyName !== 'string' || typeof parsed.cash !== 'number') {
        return { ok: false, error: 'Невірний формат файлу збереження.' };
      }
      coopSession = null;
      try { localStorage.removeItem(COOP_KEY); } catch (e) {}
      localStorage.setItem(SAVE_KEY, JSON.stringify(parsed));
      loadGame();
      if (state) saveAssetsBackup(state);
      emit('toast', { text: 'Збереження успішно імпортовано!', type: 'success' });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: 'Не вдалося прочитати файл збереження.' };
    }
  }

  function setSpeed(speed) {
    if (!state) return;
    if (speed === 0) {
      state.paused = true;
    } else {
      state.paused = false;
      state.speed = speed;
    }
    emit('stateChange', state);
  }

  function togglePause() {
    if (!state) return;
    state.paused = !state.paused;
    emit('stateChange', state);
  }

  function getAllLogos() {
    const presets = (DATA.LOGO_PRESETS || []).map(function (p) {
      return JSON.parse(JSON.stringify(p));
    });
    const custom = (state && state.customLogos) ? state.customLogos : [];
    return presets.concat(custom);
  }

  function setCompanyLogo(logoObj) {
    if (!state || !logoObj) return;
    state.logo = JSON.parse(JSON.stringify(logoObj));
    if (logoObj.bgColor) {
      state.brandColor = logoObj.bgColor;
    }
    saveGame(true);
    emit('toast', { text: 'Логотип компанії оновлено!', type: 'success' });
    emit('stateChange', state);
  }

  function saveCustomLogo(logoObj) {
    if (!state || !logoObj) return null;
    const saved = JSON.parse(JSON.stringify(logoObj));
    saved.id = 'logo_custom_' + Date.now() + '_' + Math.floor(Math.random() * 999);
    saved.isCustom = true;
    saved.name = String(saved.name || '').trim().slice(0, 24) || 'Мій логотип';
    if (!state.customLogos) state.customLogos = [];
    state.customLogos.push(saved);
    state.logo = JSON.parse(JSON.stringify(saved));
    if (saved.bgColor) {
      state.brandColor = saved.bgColor;
    }
    saveGame(true);
    emit('toast', { text: 'Створено логотип: ' + saved.name, type: 'success' });
    emit('stateChange', state);
    return saved;
  }

  function getCustomBoxes() {
    return (state && state.customBoxes) ? state.customBoxes : [];
  }

  function saveCustomBox(boxObj) {
    if (!state || !boxObj) return null;
    const saved = JSON.parse(JSON.stringify(boxObj));
    saved.id = 'box_' + Date.now() + '_' + Math.floor(Math.random() * 999);
    saved.name = String(saved.name || '').trim().slice(0, 26) || 'Коробка';
    if (!state.customBoxes) state.customBoxes = [];
    state.customBoxes.push(saved);
    saveGame(true);
    emit('toast', { text: 'Шаблон коробки збережено: ' + saved.name, type: 'success' });
    emit('stateChange', state);
    return saved;
  }

  function renameCompany(newName) {
    if (!state) return;
    const clean = String(newName == null ? '' : newName).trim().slice(0, 32);
    if (!clean) return;
    state.companyName = clean;
    saveGame(true);
    emit('stateChange', state);
  }

  function startPhoneProject(config) {
    if (!state || state.activeProject) {
      return { ok: false, error: 'Зараз уже розробляється інша модель.' };
    }
    const econ = calcConfigEconomics(config);
    if (state.cash - econ.devCost < -5000) {
      return { ok: false, error: 'Недостатньо коштів для старту розробки (потрібно $' + econ.devCost.toLocaleString('en-US') + ').' };
    }
    state.cash -= econ.devCost;
    state.activeProject = {
      config: JSON.parse(JSON.stringify(config)),
      unitCost: econ.unitCost,
      devCost: econ.devCost,
      progress: 0,
      totalWork: Math.max(20, econ.baseWork),
      phase: 'Проєктування',
      designPts: 0,
      techPts: 0,
      bugs: 0,
      fixedBugs: 0
    };
    state.paused = false;
    saveGame(true);
    emit('stateChange', state);
    return { ok: true };
  }

  function confirmReleasePhone() {
    if (!state || !state.pendingRelease) return;
    const rel = state.pendingRelease;
    const proj = rel.project;
    const evalRes = rel.evaluation;
    const marketing = findById(DATA.MARKETING_CAMPAIGNS, proj.config.marketingId) || DATA.MARKETING_CAMPAIGNS[0];
    const boxEcon = calcBoxEconomics(proj.config.box, proj.config.segmentId);

    const phone = {
      id: 'ph_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      config: proj.config,
      launchYear: state.year,
      launchWeek: state.week,
      rating: evalRes.score,
      reviews: evalRes.reviews,
      retailPrice: proj.config.retailPrice,
      unitCost: proj.unitCost,
      active: true,
      weeksOnMarket: 0,
      totalUnits: 0,
      lastWeekUnits: 0,
      totalRevenue: 0,
      totalProfit: -proj.devCost,
      hype: Math.round(marketing.hype + evalRes.score * 4 + boxEcon.hypeBonus)
    };

    state.phones.unshift(phone);
    // Cap active phones at 5 by retiring oldest if needed
    const activeOnes = state.phones.filter(function (p) { return p.active; });
    if (activeOnes.length > 5) {
      activeOnes[activeOnes.length - 1].active = false;
    }

    // Reputation & fans boost
    const repDelta = evalRes.score >= 8.0 ? 8 : evalRes.score >= 6.5 ? 4 : -3;
    state.reputation = Math.max(5, Math.min(100, state.reputation + repDelta));
    state.fans += Math.round(evalRes.score * 12 + marketing.hype * 0.8);

    addNews('Вийшов ' + proj.config.modelName + ' (оцінка ' + evalRes.score.toFixed(1) + '/10)!', {
      category: 'release',
      outlet: 'GadgetReview',
      body: 'Модель надійшла у продаж за ціною $' + proj.config.retailPrice + '.',
      impact: 'Оцінка ' + evalRes.score.toFixed(1) + '/10'
    });

    state.activeProject = null;
    state.pendingRelease = null;
    state.paused = false;
    saveGame(true);
    emit('stateChange', state);
  }

  function updatePhonePrice(phoneId, delta) {
    if (!state) return;
    const phone = findById(state.phones, phoneId);
    if (!phone) return;
    const next = Math.max(50, Math.min(12000, phone.retailPrice + delta));
    phone.retailPrice = next;
    emit('stateChange', state);
  }

  function setPhonePrice(phoneId, exactPrice) {
    if (!state) return;
    const phone = findById(state.phones, phoneId);
    if (!phone) return;
    const num = Math.round(Number(exactPrice));
    if (!isFinite(num)) return;
    phone.retailPrice = Math.max(50, Math.min(12000, num));
    saveGame(true);
    emit('stateChange', state);
  }

  function unlockDeviceType(typeId) {
    if (!state) return { ok: false, error: 'Гра не запущена.' };
    if (!state.unlockedDeviceTypes) state.unlockedDeviceTypes = ['phone'];
    if (state.unlockedDeviceTypes.indexOf(typeId) !== -1) return { ok: false, error: 'Вже відкрито.' };
    const dt = findById(DATA.DEVICE_TYPES || [], typeId);
    if (!dt) return { ok: false, error: 'Невідомий тип пристрою.' };
    if (state.rp < dt.rpCost) return { ok: false, error: 'Недостатньо RP (потрібно ' + dt.rpCost + ' RP).' };
    if (state.cash < dt.unlockCash) return { ok: false, error: 'Недостатньо коштів (потрібно $' + dt.unlockCash.toLocaleString('en-US') + ').' };

    state.rp -= dt.rpCost;
    state.cash -= dt.unlockCash;
    state.unlockedDeviceTypes.push(typeId);
    addNews(state.companyName + ' виходить у нову категорію техніки: ' + dt.name + '!', {
      category: 'company',
      outlet: 'TechUA',
      body: dt.desc
    });
    saveGame(true);
    emit('toast', { text: 'Відкрито новий напрямок: ' + dt.icon + ' ' + dt.name, type: 'success' });
    emit('stateChange', state);
    return { ok: true };
  }

  function discontinuePhone(phoneId) {
    if (!state) return;
    const phone = findById(state.phones, phoneId);
    if (!phone) return;
    phone.active = false;
    saveGame(true);
    emit('stateChange', state);
  }

  function calcCustomComponent(cat, params) {
    const p = params || {};
    let score = 25;
    let tier = 1;
    let unitCost = 20;
    let devCost = 800;
    let devWeeks = 1.0;
    let desc = '';
    let visualStyle = '';
    const rawName = String(p.name || '').trim().slice(0, 32);

    if (cat === 'screen') {
      const panelMap = {
        lcd: { base: 24, tier: 1, cost: 18, label: 'LCD', style: 'thick-bezel' },
        ips: { base: 46, tier: 2, cost: 34, label: 'IPS', style: 'notch' },
        oled: { base: 70, tier: 3, cost: 58, label: 'OLED', style: 'punchhole' },
        ltpo: { base: 86, tier: 4, cost: 96, label: 'LTPO AMOLED', style: 'island' },
        fold: { base: 94, tier: 5, cost: 175, label: 'Складаний OLED', style: 'fold' }
      };
      const panel = panelMap[p.panelType] || panelMap.ips;
      const size = Math.max(4.8, Math.min(7.8, Number(p.sizeInch) || 6.1));
      const hz = Number(p.refreshHz) || 60;
      const hzBonus = hz >= 144 ? 13 : hz >= 120 ? 10 : hz >= 90 ? 5 : 0;
      const sizeBonus = Math.round((size - 5.0) * 3);
      score = Math.max(22, Math.min(100, panel.base + hzBonus + sizeBonus));
      tier = panel.tier;
      unitCost = Math.round(panel.cost + hzBonus * 1.4 + Math.max(0, size - 5.2) * 8);
      devCost = Math.round((500 + score * 55 + tier * 600) / 100) * 100;
      devWeeks = Math.round((0.8 + tier * 0.4) * 10) / 10;
      visualStyle = panel.style;
      desc = size.toFixed(1) + '" ' + panel.label + ' • ' + hz + ' Гц';
    } else if (cat === 'camera') {
      const mp = Math.max(8, Math.min(200, Math.round(Number(p.megapixels) || 48)));
      const lenses = Math.max(1, Math.min(4, Math.round(Number(p.lensCount) || 2)));
      const ois = !!p.ois;
      score = Math.max(22, Math.min(100, Math.round(16 + Math.sqrt(mp) * 4.1 + (lenses - 1) * 6 + (ois ? 10 : 0))));
      tier = score >= 90 ? 5 : score >= 75 ? 4 : score >= 55 ? 3 : score >= 38 ? 2 : 1;
      unitCost = Math.round(10 + mp * 0.45 + lenses * 7 + (ois ? 14 : 0));
      devCost = Math.round((450 + score * 50 + lenses * 300) / 100) * 100;
      devWeeks = Math.round((0.8 + tier * 0.35) * 10) / 10;
      desc = mp + ' МП • ' + lenses + ' об’єкт.' + (ois ? ' • OIS' : '');
    } else if (cat === 'battery') {
      const mah = Math.max(2400, Math.min(7000, Math.round(Number(p.capacityMah) || 4500)));
      const watts = Math.max(10, Math.min(120, Math.round(Number(p.chargeWatts) || 33)));
      const wireless = !!p.wireless;
      score = Math.max(22, Math.min(100, Math.round(14 + ((mah - 2000) / 5000) * 48 + (watts / 120) * 26 + (wireless ? 12 : 0))));
      tier = score >= 85 ? 4 : score >= 65 ? 3 : score >= 42 ? 2 : 1;
      unitCost = Math.round(8 + (mah / 1000) * 5.2 + watts * 0.22 + (wireless ? 10 : 0));
      devCost = Math.round((350 + score * 40 + (wireless ? 700 : 0)) / 100) * 100;
      devWeeks = Math.round((0.7 + tier * 0.3) * 10) / 10;
      desc = mah + ' мА·год • ' + watts + 'W' + (wireless ? ' • Бездротова' : '');
    } else if (cat === 'body') {
      const matMap = {
        poly: { base: 24, tier: 1, cost: 16, label: 'Полікарбонат', style: 'matte' },
        alu: { base: 48, tier: 2, cost: 34, label: 'Алюміній', style: 'brushed' },
        glass: { base: 74, tier: 3, cost: 58, label: 'Скло + Алюміній', style: 'glossy' },
        titan: { base: 92, tier: 4, cost: 102, label: 'Титан + Кераміка', style: 'titanium' }
      };
      const mat = matMap[p.material] || matMap.alu;
      const slimMap = { standard: { bonus: 0, cost: 0, label: 'Стандарт' }, slim: { bonus: 5, cost: 6, label: 'Тонкий' }, ultra: { bonus: 9, cost: 14, label: 'Ультратонкий' } };
      const slim = slimMap[p.slimness] || slimMap.standard;
      score = Math.max(22, Math.min(100, mat.base + slim.bonus));
      tier = mat.tier;
      unitCost = mat.cost + slim.cost;
      devCost = Math.round((500 + score * 50) / 100) * 100;
      devWeeks = Math.round((0.9 + tier * 0.35) * 10) / 10;
      visualStyle = mat.style;
      desc = mat.label + ' • ' + slim.label;
    } else {
      // cpu
      const cores = Math.max(4, Math.min(12, Math.round(Number(p.cores) || 8)));
      const ghz = Math.max(1.6, Math.min(4.2, Number(p.clockGhz) || 2.6));
      const nm = Number(p.processNm) || 7;
      const nmBonus = nm <= 3 ? 24 : nm <= 5 ? 18 : nm <= 7 ? 11 : 4;
      const gpuMap = { basic: { bonus: 0, cost: 4, label: 'Базове GPU' }, gaming: { bonus: 8, cost: 18, label: 'Ігрове GPU' }, flagship: { bonus: 14, cost: 34, label: 'Флагман GPU' } };
      const gpu = gpuMap[p.gpuTier] || gpuMap.gaming;
      score = Math.max(24, Math.min(100, Math.round(12 + cores * 2.5 + ghz * 7.5 + nmBonus + gpu.bonus)));
      tier = score >= 90 ? 5 : score >= 75 ? 4 : score >= 55 ? 3 : score >= 38 ? 2 : 1;
      unitCost = Math.round(14 + cores * 3.5 + ghz * 9 + nmBonus * 1.8 + gpu.cost);
      devCost = Math.round((600 + score * 70) / 100) * 100;
      devWeeks = Math.round((1.0 + tier * 0.4) * 10) / 10;
      desc = cores + ' ядер • ' + ghz.toFixed(1) + ' ГГц • ' + nm + ' нм • ' + gpu.label;
    }

    const createRp = score < 48 ? 0 : Math.round((score - 45) * 2.1);
    const createCash = Math.round((1000 + Math.pow(score / 15, 2.2) * 350) / 100) * 100;

    return {
      name: rawName || ('Власний ' + (DATA.CATEGORY_LABELS[cat] || cat)),
      tier: tier,
      score: score,
      unitCost: unitCost,
      devCost: devCost,
      devWeeks: devWeeks,
      createCash: createCash,
      createRp: createRp,
      visualStyle: visualStyle,
      desc: desc
    };
  }

  function createCustomComponent(cat, params) {
    if (!state) return { ok: false, error: 'Гра не запущена.' };
    if (!DATA.COMPONENTS[cat]) return { ok: false, error: 'Невідома категорія компонента.' };
    const spec = calcCustomComponent(cat, params);
    if (state.rp < spec.createRp) {
      return { ok: false, error: 'Недостатньо RP (потрібно ' + spec.createRp + ' RP).' };
    }
    if (state.cash < spec.createCash) {
      return { ok: false, error: 'Недостатньо коштів (потрібно $' + spec.createCash.toLocaleString('en-US') + ').' };
    }

    state.rp -= spec.createRp;
    state.cash -= spec.createCash;

    const comp = {
      id: 'custom_' + cat + '_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      name: spec.name,
      tier: spec.tier,
      unlockedByDefault: true,
      isCustom: true,
      rpCost: 0,
      unlockCash: 0,
      unitCost: spec.unitCost,
      devCost: spec.devCost,
      devWeeks: spec.devWeeks,
      score: spec.score,
      visualStyle: spec.visualStyle,
      desc: spec.desc
    };

    if (!state.customComponents) {
      state.customComponents = { screen: [], camera: [], battery: [], body: [], cpu: [] };
    }
    state.customComponents[cat].push(comp);
    if (!state.unlockedComponents[cat]) state.unlockedComponents[cat] = [];
    state.unlockedComponents[cat].push(comp.id);

    addNews('Розроблено власний компонент (' + DATA.CATEGORY_LABELS[cat] + '): ' + comp.name + '!');
    saveGame(true);
    emit('toast', { text: 'Створено компонент: ' + comp.name, type: 'success' });
    emit('stateChange', state);
    return { ok: true, component: comp };
  }

  function unlockComponent(category, id) {
    if (!state) return { ok: false, error: 'Гра не запущена.' };
    const list = state.unlockedComponents[category] || [];
    if (list.indexOf(id) !== -1) return { ok: false, error: 'Вже відкрито.' };
    const comp = getComponent(category, id);
    if (!comp) return { ok: false, error: 'Не знайдено.' };
    if (state.rp < comp.rpCost) return { ok: false, error: 'Недостатньо RP.' };
    if (state.cash < comp.unlockCash) return { ok: false, error: 'Недостатньо коштів.' };

    state.rp -= comp.rpCost;
    state.cash -= comp.unlockCash;
    list.push(id);
    state.unlockedComponents[category] = list;
    saveGame(true);
    emit('toast', { text: 'Досліджено: ' + comp.name, type: 'success' });
    emit('stateChange', state);
    return { ok: true };
  }

  function unlockFeature(id) {
    if (!state) return { ok: false, error: 'Гра не запущена.' };
    if (state.unlockedFeatures.indexOf(id) !== -1) return { ok: false, error: 'Вже відкрито.' };
    const feat = findById(DATA.FEATURES, id);
    if (!feat) return { ok: false, error: 'Не знайдено.' };
    if (state.rp < feat.rpCost) return { ok: false, error: 'Недостатньо RP.' };
    if (state.cash < feat.unlockCash) return { ok: false, error: 'Недостатньо коштів.' };

    state.rp -= feat.rpCost;
    state.cash -= feat.unlockCash;
    state.unlockedFeatures.push(id);
    saveGame(true);
    emit('toast', { text: 'Функцію відкрито: ' + feat.name, type: 'success' });
    emit('stateChange', state);
    return { ok: true };
  }

  function hireEmployee(candidateId) {
    if (!state) return { ok: false, error: 'Гра не запущена.' };
    // +1 is Founder
    if (1 + state.employees.length >= getMaxStaff()) {
      return { ok: false, error: 'У поточних офісах немає вільних робочих місць. Покращте офіс або відкрийте філію у світі!' };
    }
    const idx = state.candidates.findIndex(function (c) { return c.id === candidateId; });
    if (idx === -1) return { ok: false, error: 'Кандидат більше недоступний.' };
    const cand = state.candidates[idx];
    if (state.cash < cand.hireCost) {
      return { ok: false, error: 'Недостатньо грошей для найму.' };
    }
    state.cash -= cand.hireCost;
    state.candidates.splice(idx, 1);
    state.employees.push(cand);
    saveGame(true);
    emit('toast', { text: 'Найнято: ' + cand.name, type: 'success' });
    emit('stateChange', state);
    return { ok: true };
  }

  function fireEmployee(empId) {
    if (!state) return;
    const idx = state.employees.findIndex(function (e) { return e.id === empId; });
    if (idx !== -1) {
      const removed = state.employees.splice(idx, 1)[0];
      emit('toast', { text: 'Звільнено: ' + removed.name, type: 'warn' });
      saveGame(true);
      emit('stateChange', state);
    }
  }

  function refreshCandidates() {
    if (!state) return { ok: false, error: 'Гра не запущена.' };
    if (state.cash < 500) return { ok: false, error: 'Потрібно $500 на пошук кандидатів.' };
    state.cash -= 500;
    state.candidates = generateCandidates(state.officeTier);
    emit('stateChange', state);
    return { ok: true };
  }

  function upgradeOffice() {
    if (!state) return { ok: false, error: 'Гра не запущена.' };
    const nextTier = state.officeTier + 1;
    const nextOffice = DATA.OFFICE_TIERS[nextTier];
    if (!nextOffice) return { ok: false, error: 'Досягнуто максимального рівня офісу.' };
    if (state.cash < nextOffice.upgradeCost) {
      return { ok: false, error: 'Потрібно $' + nextOffice.upgradeCost.toLocaleString('en-US') + ' для переїзду.' };
    }
    state.cash -= nextOffice.upgradeCost;
    state.officeTier = nextTier;
    state.candidates = generateCandidates(nextTier);
    addNews(state.companyName + ' переїжджає у новий офіс: ' + nextOffice.name + '!');
    saveGame(true);
    emit('toast', { text: 'Вітаємо! Новий офіс: ' + nextOffice.name, type: 'success' });
    emit('stateChange', state);
    return { ok: true };
  }

  function openStore(storeId) {
    if (!state) return { ok: false, error: 'Гра не запущена.' };
    if (!state.stores) state.stores = [];
    if (findById(state.stores, storeId)) return { ok: false, error: 'Цей магазин уже відкрито.' };
    const storeDef = findById(DATA.OFFICIAL_STORES || [], storeId);
    if (!storeDef) return { ok: false, error: 'Невідомий магазин.' };
    if (state.reputation < storeDef.minRep) {
      return { ok: false, error: 'Потрібна репутація ' + storeDef.minRep + '+.' };
    }
    if (state.cash < storeDef.openCost) {
      return { ok: false, error: 'Недостатньо коштів (потрібно $' + storeDef.openCost.toLocaleString('en-US') + ').' };
    }

    state.cash -= storeDef.openCost;
    state.stores.push({
      id: storeId,
      level: 1,
      openedYear: state.year,
      openedWeek: state.week
    });
    state.reputation = Math.min(100, state.reputation + storeDef.repBonus);
    addNews(state.companyName + ' відкрила офіційний магазин: ' + storeDef.name + '!', {
      category: 'company',
      outlet: 'БізнесВісник',
      impact: '+' + storeDef.salesBoostPct + '% продажів'
    });
    saveGame(true);
    emit('toast', { text: 'Відкрито: ' + storeDef.icon + ' ' + storeDef.name, type: 'success' });
    emit('stateChange', state);
    return { ok: true };
  }

  function upgradeStore(storeId) {
    if (!state || !state.stores) return { ok: false, error: 'Гра не запущена.' };
    const entry = findById(state.stores, storeId);
    if (!entry) return { ok: false, error: 'Магазин ще не відкрито.' };
    if (entry.level >= 3) return { ok: false, error: 'Досягнуто максимального рівня магазину.' };
    const storeDef = findById(DATA.OFFICIAL_STORES || [], storeId);
    if (!storeDef) return { ok: false, error: 'Невідомий магазин.' };
    const cost = getStoreUpgradeCost(storeDef, entry.level);
    if (!cost || state.cash < cost) {
      return { ok: false, error: 'Недостатньо коштів (потрібно $' + (cost || 0).toLocaleString('en-US') + ').' };
    }

    state.cash -= cost;
    entry.level += 1;
    state.reputation = Math.min(100, state.reputation + 2);
    addNews(state.companyName + ' розширила магазин «' + storeDef.name + '» до ' + entry.level + '-го рівня.');
    saveGame(true);
    emit('toast', { text: storeDef.name + ' покращено до рівня ' + entry.level + '!', type: 'success' });
    emit('stateChange', state);
    return { ok: true };
  }

  function closeStore(storeId) {
    if (!state || !state.stores) return { ok: false, error: 'Гра не запущена.' };
    const idx = state.stores.findIndex(function (st) { return st.id === storeId; });
    if (idx === -1) return { ok: false, error: 'Магазин не знайдено.' };
    const storeDef = findById(DATA.OFFICIAL_STORES || [], storeId);
    const refund = storeDef ? Math.round(storeDef.openCost * 0.3) : 0;
    state.stores.splice(idx, 1);
    state.cash += refund;
    if (storeDef) {
      addNews(state.companyName + ' закрила магазин «' + storeDef.name + '».');
    }
    saveGame(true);
    emit('toast', { text: 'Магазин закрито (повернуто $' + refund.toLocaleString('en-US') + ').', type: 'info' });
    emit('stateChange', state);
    return { ok: true };
  }

  function clampCoord(val, minV, maxV, fallback) {
    const n = Number(val);
    if (!isFinite(n)) return fallback;
    return Math.max(minV, Math.min(maxV, n));
  }

  function setHqLocation(country, x, y) {
    if (!state) return { ok: false, error: 'Гра не запущена.' };
    const clean = String(country == null ? '' : country).trim().slice(0, 32);
    if (!clean) return { ok: false, error: 'Введіть назву країни для головного офісу.' };
    state.hqCountry = clean;
    if (isFinite(Number(x)) && isFinite(Number(y))) {
      state.hqCoords = {
        x: clampCoord(x, 0.03, 0.97, 0.565),
        y: clampCoord(y, 0.06, 0.94, 0.295)
      };
    }
    saveGame(true);
    emit('toast', { text: 'Головний офіс: ' + clean, type: 'success' });
    emit('stateChange', state);
    return { ok: true };
  }

  function openWorldOffice(country, typeId, x, y) {
    if (!state) return { ok: false, error: 'Гра не запущена.' };
    if (!state.worldOffices) state.worldOffices = [];
    const clean = String(country == null ? '' : country).trim().slice(0, 32);
    if (!clean) return { ok: false, error: 'Введіть назву країни для нового офісу.' };
    const types = DATA.WORLD_OFFICE_TYPES || [];
    const def = findById(types, typeId) || types[0];
    if (!def) return { ok: false, error: 'Невідомий тип офісу.' };
    if (state.cash < def.openCost) {
      return { ok: false, error: 'Недостатньо коштів (потрібно $' + def.openCost.toLocaleString('en-US') + ').' };
    }

    state.cash -= def.openCost;
    state.worldOffices.push({
      id: 'wo_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      country: clean,
      typeId: def.id,
      x: clampCoord(x, 0.03, 0.97, 0.5),
      y: clampCoord(y, 0.06, 0.94, 0.45),
      openedYear: state.year,
      openedWeek: state.week
    });
    state.reputation = Math.min(100, state.reputation + (def.repBonus || 2));
    addNews(state.companyName + ' відкрила офіс (' + def.name + ') у країні: ' + clean + '!', {
      category: 'world',
      outlet: 'GlobalTech Daily',
      impact: '+' + def.extraStaff + ' місць персоналу'
    });
    saveGame(true);
    emit('toast', { text: def.icon + ' Відкрито офіс у країні: ' + clean, type: 'success' });
    emit('stateChange', state);
    return { ok: true };
  }

  function renameWorldOffice(officeId, newCountry) {
    if (!state || !state.worldOffices) return { ok: false, error: 'Гра не запущена.' };
    const clean = String(newCountry == null ? '' : newCountry).trim().slice(0, 32);
    if (!clean) return { ok: false, error: 'Назва країни не може бути порожньою.' };
    const entry = findById(state.worldOffices, officeId);
    if (!entry) return { ok: false, error: 'Офіс не знайдено.' };
    entry.country = clean;
    saveGame(true);
    emit('toast', { text: 'Країну офісу змінено на: ' + clean, type: 'success' });
    emit('stateChange', state);
    return { ok: true };
  }

  function upgradeWorldOffice(officeId) {
    if (!state || !state.worldOffices) return { ok: false, error: 'Гра не запущена.' };
    const entry = findById(state.worldOffices, officeId);
    if (!entry) return { ok: false, error: 'Офіс не знайдено.' };
    const types = DATA.WORLD_OFFICE_TYPES || [];
    const curIdx = types.findIndex(function (t) { return t.id === entry.typeId; });
    if (curIdx === -1 || curIdx >= types.length - 1) {
      return { ok: false, error: 'Досягнуто максимального рівня цього офісу.' };
    }
    const curDef = types[curIdx];
    const nextDef = types[curIdx + 1];
    const cost = Math.max(1000, nextDef.openCost - curDef.openCost);
    if (state.cash < cost) {
      return { ok: false, error: 'Недостатньо коштів (потрібно $' + cost.toLocaleString('en-US') + ').' };
    }
    state.cash -= cost;
    entry.typeId = nextDef.id;
    state.reputation = Math.min(100, state.reputation + 2);
    addNews(state.companyName + ' розширила офіс у країні ' + entry.country + ' до рівня: ' + nextDef.name + '.');
    saveGame(true);
    emit('toast', { text: entry.country + ': оновлено до ' + nextDef.name, type: 'success' });
    emit('stateChange', state);
    return { ok: true };
  }

  function closeWorldOffice(officeId) {
    if (!state || !state.worldOffices) return { ok: false, error: 'Гра не запущена.' };
    const idx = state.worldOffices.findIndex(function (o) { return o.id === officeId; });
    if (idx === -1) return { ok: false, error: 'Офіс не знайдено.' };
    const entry = state.worldOffices[idx];
    const types = DATA.WORLD_OFFICE_TYPES || [];
    const def = findById(types, entry.typeId) || types[0];
    const extra = def ? (def.extraStaff || 0) : 0;
    if (getMaxStaff() - extra < 1 + state.employees.length) {
      return { ok: false, error: 'Спочатку звільніть частину працівників, щоб закрити цей офіс.' };
    }
    const refund = def ? Math.round(def.openCost * 0.3) : 0;
    state.worldOffices.splice(idx, 1);
    state.cash += refund;
    addNews(state.companyName + ' закрила офіс у країні ' + entry.country + '.');
    saveGame(true);
    emit('toast', { text: 'Офіс у країні ' + entry.country + ' закрито (+$' + refund.toLocaleString('en-US') + ').', type: 'info' });
    emit('stateChange', state);
    return { ok: true };
  }

  // ---- ALLIANCES & 2-PLAYER HOTSEAT CO-OP ----
  function syncCoopAlliance() {
    if (!coopSession || !coopSession.active || !state) return;
    const otherIdx = 1 - coopSession.activePlayerIdx;
    const otherP = coopSession.players[otherIdx];
    if (!otherP || !otherP.state) return;
    coopSession.players[coopSession.activePlayerIdx].state = state;
    if (state.alliance && otherP.state.alliance && state.alliance.id === otherP.state.alliance.id) {
      otherP.state.alliance = JSON.parse(JSON.stringify(state.alliance));
    }
    try { localStorage.setItem(COOP_KEY, JSON.stringify(coopSession)); } catch (e) {}
  }

  function addAllianceXp(ally, amount) {
    if (!ally) return;
    ally.xp = (ally.xp || 0) + amount;
    while (ally.level < 5 && ally.xp >= ally.level * 100) {
      ally.xp -= ally.level * 100;
      ally.level += 1;
    }
  }

  function createAlliance(name, tag, icon, focus) {
    if (!state) return { ok: false, error: 'Гра не запущена.' };
    if (state.alliance) return { ok: false, error: 'Ви вже перебуваєте в альянсі.' };
    const cleanName = String(name == null ? '' : name).trim().slice(0, 28);
    if (cleanName.length < 2) return { ok: false, error: 'Введіть назву альянсу (мін. 2 символи).' };
    const cleanTag = String(tag == null ? '' : tag).trim().toUpperCase().replace(/[^A-Z0-9А-ЯІЇЄҐ]/g, '').slice(0, 5) || 'ALLY';
    if (state.cash < 5000) return { ok: false, error: 'Потрібно $5,000 для створення альянсу.' };

    const prof = loadPlayerProfile();
    const myNick = state.playerNick || prof.nick || 'Ви';
    const members = [{ id: 'self', nick: myNick, company: state.companyName, isSelf: true }];

    if (coopSession && coopSession.active) {
      const otherP = coopSession.players[1 - coopSession.activePlayerIdx];
      if (otherP && otherP.state) {
        members.push({ id: 'coop_' + (1 - coopSession.activePlayerIdx), nick: otherP.nick, company: otherP.state.companyName, isSelf: false });
      }
    }

    state.cash -= 5000;
    state.alliance = {
      id: 'ally_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      name: cleanName,
      tag: cleanTag,
      icon: icon || '🛡️',
      focus: focus || 'sales',
      level: 1,
      xp: 0,
      treasury: 0,
      lastProjectWeek: -10,
      members: members
    };

    if (coopSession && coopSession.active) {
      const otherP = coopSession.players[1 - coopSession.activePlayerIdx];
      if (otherP && otherP.state && !otherP.state.alliance) {
        otherP.state.alliance = JSON.parse(JSON.stringify(state.alliance));
      }
      syncCoopAlliance();
    }

    addNews(state.companyName + ' заснувала альянс [' + cleanTag + '] ' + cleanName + '!', {
      category: 'company',
      outlet: 'БізнесВісник',
      body: 'Новий технологічний союз об’єднує компанії для спільного прориву.',
      impact: 'Створено альянс'
    });
    saveGame(true);
    emit('toast', { text: (icon || '🛡️') + ' Створено альянс [' + cleanTag + '] ' + cleanName + '!', type: 'success' });
    emit('stateChange', state);
    return { ok: true };
  }

  function inviteFriendToAlliance(friendId) {
    if (!state || !state.alliance) return { ok: false, error: 'Спочатку створіть або приєднайтеся до альянсу.' };
    const prof = loadPlayerProfile();
    const friend = prof.friends.find(function (f) { return f.id === friendId; });
    if (!friend) return { ok: false, error: 'Друга не знайдено.' };
    const exists = state.alliance.members.some(function (m) {
      return m.id === friend.id || m.nick.toLowerCase() === friend.nick.toLowerCase();
    });
    if (exists) return { ok: false, error: friend.nick + ' уже в альянсі.' };

    state.alliance.members.push({
      id: friend.id,
      nick: friend.nick,
      company: friend.company || (friend.nick + ' Tech'),
      isSelf: false
    });
    addAllianceXp(state.alliance, 20);
    syncCoopAlliance();

    addNews(friend.nick + ' (' + friend.company + ') приєднався до альянсу [' + state.alliance.tag + '] ' + state.alliance.name + '!', {
      category: 'company',
      outlet: 'TechUA',
      impact: '+20 XP альянсу'
    });
    saveGame(true);
    emit('toast', { text: friend.nick + ' прийняв запрошення в альянс!', type: 'success' });
    emit('stateChange', state);
    return { ok: true };
  }

  function exportAllianceCode() {
    if (!state || !state.alliance) return '';
    const json = JSON.stringify(state.alliance);
    return 'SB-ALLY-' + btoa(unescape(encodeURIComponent(json)));
  }

  function joinAllianceByCode(rawCode) {
    if (!state) return { ok: false, error: 'Гра не запущена.' };
    const raw = String(rawCode == null ? '' : rawCode).trim();
    if (raw.indexOf('SB-ALLY-') !== 0) {
      return { ok: false, error: 'Вставте коректний код альянсу (починається з SB-ALLY-).' };
    }
    try {
      const b64 = raw.slice('SB-ALLY-'.length).trim();
      const parsed = JSON.parse(decodeURIComponent(escape(atob(b64))));
      if (!parsed || !parsed.name || !parsed.tag) {
        return { ok: false, error: 'Невірний код альянсу.' };
      }
      const prof = loadPlayerProfile();
      const myNick = state.playerNick || prof.nick || 'Ви';
      const members = Array.isArray(parsed.members) ? parsed.members.slice() : [];
      const alreadyIn = members.some(function (m) { return m.nick && m.nick.toLowerCase() === myNick.toLowerCase(); });
      if (!alreadyIn) {
        members.push({ id: 'self_' + Date.now(), nick: myNick, company: state.companyName, isSelf: true });
      }
      state.alliance = {
        id: String(parsed.id || ('ally_' + Date.now())),
        name: String(parsed.name).slice(0, 28),
        tag: String(parsed.tag).slice(0, 5),
        icon: String(parsed.icon || '🛡️'),
        focus: String(parsed.focus || 'sales'),
        level: Math.max(1, Math.min(5, Number(parsed.level) || 1)),
        xp: Number(parsed.xp) || 0,
        treasury: Number(parsed.treasury) || 0,
        lastProjectWeek: typeof parsed.lastProjectWeek === 'number' ? parsed.lastProjectWeek : -10,
        members: members
      };
      addNews(state.companyName + ' приєдналася до альянсу [' + state.alliance.tag + '] ' + state.alliance.name + '!', {
        category: 'company',
        outlet: 'БізнесВісник'
      });
      saveGame(true);
      emit('toast', { text: 'Ви приєдналися до альянсу [' + state.alliance.tag + '] ' + state.alliance.name + '!', type: 'success' });
      emit('stateChange', state);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: 'Не вдалося розпізнати код альянсу.' };
    }
  }

  function contributeToAlliance(amount) {
    if (!state || !state.alliance) return { ok: false, error: 'Немає активного альянсу.' };
    const amt = Math.round(Number(amount) || 3000);
    if (amt <= 0 || state.cash < amt) {
      return { ok: false, error: 'Недостатньо коштів (потрібно $' + amt.toLocaleString('en-US') + ').' };
    }
    state.cash -= amt;
    state.alliance.treasury = (state.alliance.treasury || 0) + amt;
    addAllianceXp(state.alliance, 35);
    state.reputation = Math.min(100, state.reputation + 1);
    syncCoopAlliance();
    saveGame(true);
    emit('toast', { text: 'Внесено $' + amt.toLocaleString('en-US') + ' у казну альянсу (+35 XP)!', type: 'success' });
    emit('stateChange', state);
    return { ok: true };
  }

  function launchAllianceProject() {
    if (!state || !state.alliance) return { ok: false, error: 'Немає активного альянсу.' };
    const ally = state.alliance;
    const lastW = typeof ally.lastProjectWeek === 'number' ? ally.lastProjectWeek : -10;
    const diff = state.totalWeeks - lastW;
    if (diff < 8) {
      return { ok: false, error: 'Спільний саміт доступний через ' + (8 - diff) + ' тиж.' };
    }
    const cost = 4000;
    const treas = ally.treasury || 0;
    if (treas + state.cash < cost) {
      return { ok: false, error: 'Потрібно $4,000 (з казни або бюджету компанії).' };
    }
    const fromTreas = Math.min(treas, cost);
    const fromCash = cost - fromTreas;
    ally.treasury = treas - fromTreas;
    state.cash -= fromCash;
    ally.lastProjectWeek = state.totalWeeks;

    state.fans += 40;
    state.rp += 6;
    state.reputation = Math.min(100, state.reputation + 3);
    for (let i = 0; i < state.phones.length; i++) {
      if (state.phones[i].active) state.phones[i].hype += 15;
    }
    addAllianceXp(ally, 40);
    syncCoopAlliance();

    addNews('Альянс [' + ally.tag + '] ' + ally.name + ' провів глобальний техносаміт!', {
      category: 'company',
      outlet: 'GlobalTech Daily',
      body: 'Учасники альянсу представили спільні інновації та підкорили пресу.',
      impact: '+40 фанатів • +15 хайпу • +6 RP • +3 реп.'
    });
    saveGame(true);
    emit('toast', { text: '🚀 Спільний саміт альянсу успішний! +40 фанатів, +6 RP, +15 хайпу.', type: 'success' });
    emit('stateChange', state);
    return { ok: true };
  }

  function leaveAlliance() {
    if (!state || !state.alliance) return { ok: false, error: 'Немає активного альянсу.' };
    const name = state.alliance.name;
    state.alliance = null;
    if (coopSession && coopSession.active) {
      coopSession.players[coopSession.activePlayerIdx].state = state;
      try { localStorage.setItem(COOP_KEY, JSON.stringify(coopSession)); } catch (e) {}
    }
    addNews(state.companyName + ' вийшла з альянсу «' + name + '».', { category: 'company', outlet: 'БізнесВісник' });
    saveGame(true);
    emit('toast', { text: 'Ви вийшли з альянсу «' + name + '».', type: 'info' });
    emit('stateChange', state);
    return { ok: true };
  }

  function getCoopStatus() {
    if (!coopSession || !coopSession.active) return { active: false };
    coopSession.players[coopSession.activePlayerIdx].state = state;
    return {
      active: true,
      activePlayerIdx: coopSession.activePlayerIdx,
      turnsPerSwitch: coopSession.turnsPerSwitch,
      weeksLeftInTurn: coopSession.weeksLeftInTurn,
      players: coopSession.players.map(function (p) {
        const ps = p.state || {};
        return {
          nick: p.nick,
          companyName: ps.companyName || 'Company',
          country: ps.hqCountry || 'Україна',
          color: ps.brandColor || '#2563eb',
          cash: Math.round(ps.cash || 0),
          fans: Math.round(ps.fans || 0),
          sold: ps.totalPhonesSold || 0,
          rep: ps.reputation || 15,
          year: ps.year || 2015,
          week: ps.week || 1,
          allianceName: ps.alliance ? ('[' + ps.alliance.tag + '] ' + ps.alliance.name) : null
        };
      })
    };
  }

  function startCoopHotseat(friendNick, friendCompany, friendCountry, friendColor, turnsPerSwitch, joinSharedAlliance) {
    if (!state) return { ok: false, error: 'Спочатку почніть або завантажте гру для Гравця 1.' };
    const cleanNick = String(friendNick == null ? '' : friendNick).trim().slice(0, 24);
    if (cleanNick.length < 2) return { ok: false, error: 'Введіть нік друга (мін. 2 символи).' };
    const prof = loadPlayerProfile();
    const p1Nick = state.playerNick || prof.nick || 'Гравець 1';
    if (cleanNick.toLowerCase() === p1Nick.toLowerCase()) {
      return { ok: false, error: 'Нік другого гравця має відрізнятися від вашого.' };
    }
    const cleanComp = String(friendCompany == null ? '' : friendCompany).trim().slice(0, 32) || (cleanNick + ' Tech');
    const cleanCountry = String(friendCountry == null ? '' : friendCountry).trim().slice(0, 32) || 'Польща';
    const p2Color = friendColor || '#16a34a';
    const turns = Math.max(2, Math.min(12, Math.round(Number(turnsPerSwitch) || 4)));

    const p2State = createInitialState(cleanComp, p2Color, null, cleanCountry);
    p2State.playerNick = cleanNick;
    p2State.year = state.year;
    p2State.week = state.week;
    p2State.totalWeeks = state.totalWeeks;

    if (joinSharedAlliance && state.alliance) {
      const exists = state.alliance.members.some(function (m) {
        return m.nick.toLowerCase() === cleanNick.toLowerCase();
      });
      if (!exists) {
        state.alliance.members.push({ id: 'coop_1', nick: cleanNick, company: cleanComp, isSelf: false });
      }
      p2State.alliance = JSON.parse(JSON.stringify(state.alliance));
    }

    coopSession = {
      active: true,
      activePlayerIdx: 0,
      turnsPerSwitch: turns,
      weeksLeftInTurn: turns,
      players: [
        { nick: p1Nick, state: state },
        { nick: cleanNick, state: p2State }
      ]
    };
    try { localStorage.setItem(COOP_KEY, JSON.stringify(coopSession)); } catch (e) {}
    emit('toast', { text: '🎮 Запущено гру вдвох! Хід гравця: ' + p1Nick, type: 'success' });
    emit('stateChange', state);
    return { ok: true };
  }

  function switchCoopTurn() {
    if (!coopSession || !coopSession.active) return { ok: false, error: 'Режим 2 гравців не активний.' };
    const prevIdx = coopSession.activePlayerIdx;
    coopSession.players[prevIdx].state = state;
    syncCoopAlliance();

    const nextIdx = 1 - prevIdx;
    coopSession.activePlayerIdx = nextIdx;
    coopSession.weeksLeftInTurn = coopSession.turnsPerSwitch;
    state = coopSession.players[nextIdx].state;
    state.paused = false;
    saveGame(true);
    emit('toast', { text: '🎮 Хід гравця: ' + coopSession.players[nextIdx].nick + ' (' + state.companyName + ')!', type: 'success' });
    emit('stateChange', state);
    return { ok: true };
  }

  function stopCoopHotseat() {
    if (!coopSession || !coopSession.active) return { ok: false, error: 'Режим 2 гравців не активний.' };
    coopSession.players[coopSession.activePlayerIdx].state = state;
    state = coopSession.players[0].state;
    coopSession = null;
    try { localStorage.removeItem(COOP_KEY); } catch (e) {}
    saveGame(true);
    emit('toast', { text: 'Режим гри вдвох завершено. Повернуто компанію Гравця 1.', type: 'info' });
    emit('stateChange', state);
    return { ok: true };
  }

  function takeLoan(amount) {
    if (!state) return { ok: false, error: 'Гра не запущена.' };
    if (state.debt + amount > 150000) {
      return { ok: false, error: 'Перевищено максимальний кредитний ліміт ($150,000).' };
    }
    state.cash += amount;
    state.debt += amount;
    saveGame(true);
    emit('toast', { text: 'Отримано кредит: +$' + amount.toLocaleString('en-US'), type: 'info' });
    emit('stateChange', state);
    return { ok: true };
  }

  function repayLoan(amount) {
    if (!state || state.debt <= 0) return { ok: false, error: 'Борг відсутній.' };
    const toPay = Math.min(state.debt, amount);
    if (state.cash < toPay) return { ok: false, error: 'Недостатньо готівки для погашення.' };
    state.cash -= toPay;
    state.debt -= toPay;
    saveGame(true);
    emit('toast', { text: 'Погашено кредит на $' + toPay.toLocaleString('en-US'), type: 'success' });
    emit('stateChange', state);
    return { ok: true };
  }

  function resolveEvent(choiceIndex) {
    if (!state || !state.pendingEvent) return;
    const ev = state.pendingEvent;
    const choice = ev.choices[choiceIndex];
    if (choice && choice.effect) {
      const ef = choice.effect;
      if (ef.cash) state.cash += ef.cash;
      if (ef.rp) state.rp += ef.rp;
      if (ef.fans) state.fans = Math.max(0, state.fans + ef.fans);
      if (ef.rep) state.reputation = Math.max(0, Math.min(100, state.reputation + ef.rep));
      if (ef.hypeAdd) {
        for (let i = 0; i < state.phones.length; i++) {
          if (state.phones[i].active) state.phones[i].hype += ef.hypeAdd;
        }
      }
      if (ef.hypeMult) {
        for (let i = 0; i < state.phones.length; i++) {
          if (state.phones[i].active) state.phones[i].hype = Math.round(state.phones[i].hype * ef.hypeMult);
        }
      }
      addNews(ev.title + ': ' + choice.label);
    }
    state.pendingEvent = null;
    state.paused = false;
    saveGame(true);
    emit('stateChange', state);
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', function () {
      if (state) saveGame(true);
    });
    window.addEventListener('pagehide', function () {
      if (state) saveGame(true);
    });
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && state) saveGame(true);
    });
  }

  return {
    on: on,
    getState: function () { return state; },
    getSavedAssetsBackup: getSavedAssetsBackup,
    getExpectedTech: getExpectedTech,
    calcConfigEconomics: calcConfigEconomics,
    estimateProjectPreview: estimateProjectPreview,
    getWeeklyExpenses: getWeeklyExpenses,
    getWeeklyStats: getWeeklyStats,
    getMarketShares: getMarketShares,
    getPlayerMarketSharePct: getPlayerMarketSharePct,
    newGame: newGame,
    saveGame: saveGame,
    hasSave: hasSave,
    getSaveSummary: getSaveSummary,
    loadGame: loadGame,
    exportSaveJson: exportSaveJson,
    importSaveJson: importSaveJson,
    setSpeed: setSpeed,
    togglePause: togglePause,
    renameCompany: renameCompany,
    getAllLogos: getAllLogos,
    setCompanyLogo: setCompanyLogo,
    saveCustomLogo: saveCustomLogo,
    getDefaultBox: getDefaultBox,
    calcBoxEconomics: calcBoxEconomics,
    getCustomBoxes: getCustomBoxes,
    saveCustomBox: saveCustomBox,
    getDeviceType: getDeviceType,
    unlockDeviceType: unlockDeviceType,
    startPhoneProject: startPhoneProject,
    confirmReleasePhone: confirmReleasePhone,
    updatePhonePrice: updatePhonePrice,
    setPhonePrice: setPhonePrice,
    discontinuePhone: discontinuePhone,
    getAllComponents: getAllComponents,
    getComponent: getComponent,
    calcCustomComponent: calcCustomComponent,
    createCustomComponent: createCustomComponent,
    unlockComponent: unlockComponent,
    unlockFeature: unlockFeature,
    hireEmployee: hireEmployee,
    fireEmployee: fireEmployee,
    refreshCandidates: refreshCandidates,
    upgradeOffice: upgradeOffice,
    getWorldOfficesSummary: getWorldOfficesSummary,
    getMaxStaff: getMaxStaff,
    setHqLocation: setHqLocation,
    openWorldOffice: openWorldOffice,
    renameWorldOffice: renameWorldOffice,
    upgradeWorldOffice: upgradeWorldOffice,
    closeWorldOffice: closeWorldOffice,
    getStoresSummary: getStoresSummary,
    getStoreUpgradeCost: getStoreUpgradeCost,
    openStore: openStore,
    upgradeStore: upgradeStore,
    closeStore: closeStore,
    takeLoan: takeLoan,
    repayLoan: repayLoan,
    resolveEvent: resolveEvent,
    markAllNewsRead: markAllNewsRead,
    publishPressRelease: publishPressRelease,
    getPlayerProfile: getPlayerProfile,
    hasPlayerNickname: hasPlayerNickname,
    setPlayerNickname: setPlayerNickname,
    exportMyFriendCode: exportMyFriendCode,
    addFriendByInput: addFriendByInput,
    removeFriend: removeFriend,
    collaborateWithFriend: collaborateWithFriend,
    giftFriend: giftFriend,
    getAllianceBonuses: getAllianceBonuses,
    createAlliance: createAlliance,
    inviteFriendToAlliance: inviteFriendToAlliance,
    exportAllianceCode: exportAllianceCode,
    joinAllianceByCode: joinAllianceByCode,
    contributeToAlliance: contributeToAlliance,
    launchAllianceProject: launchAllianceProject,
    leaveAlliance: leaveAlliance,
    getCoopStatus: getCoopStatus,
    startCoopHotseat: startCoopHotseat,
    switchCoopTurn: switchCoopTurn,
    stopCoopHotseat: stopCoopHotseat
  };
})();
