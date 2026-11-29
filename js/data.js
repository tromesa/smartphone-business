window.PhoneTycoon = window.PhoneTycoon || {};

window.PhoneTycoon.DATA = {
  BRAND_COLORS: [
    { id: 'blue', name: 'Корпоративний синій', hex: '#2563eb' },
    { id: 'emerald', name: 'Смарагдовий', hex: '#16a34a' },
    { id: 'indigo', name: 'Глибокий індиго', hex: '#4f46e5' },
    { id: 'crimson', name: 'Рубіновий', hex: '#dc2626' },
    { id: 'amber', name: 'Бурштиновий', hex: '#d97706' },
    { id: 'slate', name: 'Графітовий', hex: '#334155' }
  ],

  OFFICE_TIERS: [
    {
      tier: 0,
      name: 'Гараж',
      maxStaff: 2,
      weeklyRent: 300,
      upgradeCost: 0,
      desc: 'Стартова майстерня з базовим верстаком для перших прототипів.'
    },
    {
      tier: 1,
      name: 'Малий офіс',
      maxStaff: 5,
      weeklyRent: 1200,
      upgradeCost: 18000,
      desc: 'Світле приміщення для невеликої команди інженерів та дизайнерів.'
    },
    {
      tier: 2,
      name: 'Бізнес-центр',
      maxStaff: 9,
      weeklyRent: 3500,
      upgradeCost: 85000,
      desc: 'Сучасний поверх із вітриною моделей, переговорною та серверною.'
    },
    {
      tier: 3,
      name: 'Штаб-квартира',
      maxStaff: 14,
      weeklyRent: 8000,
      upgradeCost: 320000,
      desc: 'Власний технологічний кампус із R&D-лабораторією світового рівня.'
    }
  ],

  SEGMENTS: [
    {
      id: 'budget',
      name: 'Бюджетний',
      desc: 'Доступні смартфони для масового покупця. Головне — низька ціна та батарея.',
      priorityLabel: 'Головне: Батарея (28%), Екран (18%), ЦП (16%)',
      keyStats: ['battery', 'screen'],
      techMult: 0.78,
      devCostMult: 0.9,
      devWeeksMult: 0.9,
      recommendedLayout: 'single',
      idealPriceMin: 120,
      idealPriceMax: 240,
      baseDemand: 420,
      weights: { cpu: 0.16, camera: 0.12, screen: 0.18, battery: 0.28, design: 0.16, features: 0.10 }
    },
    {
      id: 'midrange',
      name: 'Середній',
      desc: 'Оптимальний баланс ціни, дизайну та продуктивності.',
      priorityLabel: 'Головне: ЦП (20%), Камера (20%), Екран (20%)',
      keyStats: ['cpu', 'camera', 'screen'],
      techMult: 1.05,
      devCostMult: 1.0,
      devWeeksMult: 1.0,
      recommendedLayout: 'dual',
      idealPriceMin: 260,
      idealPriceMax: 460,
      baseDemand: 320,
      weights: { cpu: 0.20, camera: 0.20, screen: 0.20, battery: 0.16, design: 0.14, features: 0.10 }
    },
    {
      id: 'flagship',
      name: 'Флагман',
      desc: 'Преміальні пристрої з топовим екраном, матеріалами та всіма функціями.',
      priorityLabel: 'Головне: ЦП (22%), Камера (22%), Екран (20%), Корпус (14%)',
      keyStats: ['cpu', 'camera', 'screen', 'body'],
      techMult: 1.45,
      devCostMult: 1.3,
      devWeeksMult: 1.25,
      recommendedLayout: 'triple',
      idealPriceMin: 600,
      idealPriceMax: 1050,
      baseDemand: 190,
      weights: { cpu: 0.22, camera: 0.22, screen: 0.20, battery: 0.10, design: 0.14, features: 0.12 }
    },
    {
      id: 'gaming',
      name: 'Ігровий',
      desc: 'Потужний процесор, швидкий екран і велика батарея для мобільних ігор.',
      priorityLabel: 'Головне: ЦП (34%), Екран (26%), Батарея (20%)',
      keyStats: ['cpu', 'screen', 'battery'],
      techMult: 1.22,
      devCostMult: 1.15,
      devWeeksMult: 1.1,
      recommendedLayout: 'bar',
      idealPriceMin: 420,
      idealPriceMax: 780,
      baseDemand: 210,
      weights: { cpu: 0.34, camera: 0.08, screen: 0.26, battery: 0.20, design: 0.06, features: 0.06 }
    },
    {
      id: 'camera',
      name: 'Камерофон',
      desc: 'Акцент на мобільну фотографію, стильний корпус і яскравий дисплей.',
      priorityLabel: 'Головне: Камера (38%), Екран (20%), Дизайн (12%)',
      keyStats: ['camera', 'screen'],
      techMult: 1.22,
      devCostMult: 1.15,
      devWeeksMult: 1.1,
      recommendedLayout: 'triple',
      idealPriceMin: 450,
      idealPriceMax: 880,
      baseDemand: 215,
      weights: { cpu: 0.14, camera: 0.38, screen: 0.20, battery: 0.10, design: 0.12, features: 0.06 }
    }
  ],

  CATEGORY_LABELS: {
    screen: 'Дисплей',
    camera: 'Камера',
    battery: 'Батарея',
    body: 'Корпус',
    cpu: 'Процесор'
  },

  CATEGORY_ICONS: {
    screen: '📱',
    camera: '📷',
    battery: '🔋',
    body: '🛡️',
    cpu: '⚙️'
  },

  COMPONENT_ORDER: ['screen', 'camera', 'battery', 'body', 'cpu'],

  COMPONENTS: {
    body: [
      {
        id: 'body_poly',
        name: 'Полікарбонат',
        tier: 1,
        unlockedByDefault: true,
        rpCost: 0,
        unlockCash: 0,
        unitCost: 18,
        devCost: 600,
        devWeeks: 1.0,
        score: 24,
        visualStyle: 'matte',
        desc: 'Легкий практичний пластик для перших доступних моделей.'
      },
      {
        id: 'body_alu',
        name: 'Матовий алюміній',
        tier: 2,
        unlockedByDefault: false,
        rpCost: 22,
        unlockCash: 4000,
        unitCost: 36,
        devCost: 1500,
        devWeeks: 1.4,
        score: 50,
        visualStyle: 'brushed',
        desc: 'Міцний металевий корпус із приємним холодком у руці.'
      },
      {
        id: 'body_glass',
        name: 'Загартоване скло + Алюміній',
        tier: 3,
        unlockedByDefault: false,
        rpCost: 65,
        unlockCash: 16000,
        unitCost: 62,
        devCost: 3500,
        devWeeks: 1.8,
        score: 76,
        visualStyle: 'glossy',
        desc: 'Преміальний сендвіч зі скла та металу з підтримкою бездротової зарядки.'
      },
      {
        id: 'body_titan',
        name: 'Титан + Кераміка',
        tier: 4,
        unlockedByDefault: false,
        rpCost: 150,
        unlockCash: 55000,
        unitCost: 108,
        devCost: 8000,
        devWeeks: 2.3,
        score: 98,
        visualStyle: 'titanium',
        desc: 'Надміцна титанова рамка та керамічна спинка флагманського рівня.'
      }
    ],

    screen: [
      {
        id: 'scr_lcd',
        name: 'LCD 5.0" HD',
        tier: 1,
        unlockedByDefault: true,
        rpCost: 0,
        unlockCash: 0,
        unitCost: 22,
        devCost: 700,
        devWeeks: 1.0,
        score: 24,
        visualStyle: 'thick-bezel',
        desc: 'Базовий HD-дисплей із помітними рамками.'
      },
      {
        id: 'scr_ips',
        name: 'IPS 5.8" FullHD',
        tier: 2,
        unlockedByDefault: false,
        rpCost: 20,
        unlockCash: 3500,
        unitCost: 42,
        devCost: 1600,
        devWeeks: 1.3,
        score: 48,
        visualStyle: 'notch',
        desc: 'Чіткий екран із природними кольорами та вирізом-краплею.'
      },
      {
        id: 'scr_oled90',
        name: 'OLED 6.3" 90Hz',
        tier: 3,
        unlockedByDefault: false,
        rpCost: 60,
        unlockCash: 15000,
        unitCost: 72,
        devCost: 3600,
        devWeeks: 1.7,
        score: 74,
        visualStyle: 'punchhole',
        desc: 'Насичений контраст, глибокий чорний та плавні 90 Гц.'
      },
      {
        id: 'scr_ltpo',
        name: 'LTPO AMOLED 6.7" 120Hz',
        tier: 4,
        unlockedByDefault: false,
        rpCost: 140,
        unlockCash: 48000,
        unitCost: 118,
        devCost: 7500,
        devWeeks: 2.2,
        score: 92,
        visualStyle: 'island',
        desc: 'Адаптивна частота 1–120 Гц, мінімальні рамки та висока яскравість.'
      },
      {
        id: 'scr_fold',
        name: 'Складаний OLED 7.4"',
        tier: 5,
        unlockedByDefault: false,
        rpCost: 250,
        unlockCash: 110000,
        unitCost: 210,
        devCost: 16000,
        devWeeks: 3.0,
        score: 100,
        visualStyle: 'fold',
        desc: 'Гнучкий дисплей нового покоління для унікальних флагманів.'
      }
    ],

    cpu: [
      {
        id: 'cpu_quad',
        name: 'Базовий 4-ядерний',
        tier: 1,
        unlockedByDefault: true,
        rpCost: 0,
        unlockCash: 0,
        unitCost: 24,
        devCost: 800,
        devWeeks: 1.1,
        score: 25,
        desc: 'Енергоефективний чіп для щоденних завдань і месенджерів.'
      },
      {
        id: 'cpu_octa',
        name: 'Середній 8-ядерний',
        tier: 2,
        unlockedByDefault: false,
        rpCost: 24,
        unlockCash: 4500,
        unitCost: 48,
        devCost: 1800,
        devWeeks: 1.5,
        score: 50,
        desc: 'Упевнена швидкодія в додатках та популярних мобільних іграх.'
      },
      {
        id: 'cpu_flagship',
        name: 'Флагманський SoC',
        tier: 3,
        unlockedByDefault: false,
        rpCost: 70,
        unlockCash: 18000,
        unitCost: 88,
        devCost: 4500,
        devWeeks: 2.0,
        score: 76,
        desc: 'Топова продуктивність та швидка обробка фото й відео.'
      },
      {
        id: 'cpu_neural',
        name: 'Власний чіп Neural X',
        tier: 4,
        unlockedByDefault: false,
        rpCost: 165,
        unlockCash: 60000,
        unitCost: 135,
        devCost: 9500,
        devWeeks: 2.5,
        score: 94,
        desc: 'Власна архітектура з виділеним нейропроцесором.'
      },
      {
        id: 'cpu_quantum',
        name: 'NPU Pro Ultra',
        tier: 5,
        unlockedByDefault: false,
        rpCost: 280,
        unlockCash: 130000,
        unitCost: 190,
        devCost: 18000,
        devWeeks: 3.1,
        score: 100,
        desc: 'Рекордна потужність для локального ШІ та консольної графіки.'
      }
    ],

    camera: [
      {
        id: 'cam_8mp',
        name: '8 МП Одинарна',
        tier: 1,
        unlockedByDefault: true,
        rpCost: 0,
        unlockCash: 0,
        unitCost: 14,
        devCost: 500,
        devWeeks: 0.9,
        score: 22,
        desc: 'Простий модуль для денних знімків і відеодзвінків.'
      },
      {
        id: 'cam_16mp',
        name: '16 МП Подвійна',
        tier: 2,
        unlockedByDefault: false,
        rpCost: 20,
        unlockCash: 3500,
        unitCost: 30,
        devCost: 1400,
        devWeeks: 1.2,
        score: 46,
        desc: 'Основний сенсор і ширококутний об’єктив із портретним режимом.'
      },
      {
        id: 'cam_48mp',
        name: '48 МП OIS Потрійна',
        tier: 3,
        unlockedByDefault: false,
        rpCost: 60,
        unlockCash: 15000,
        unitCost: 58,
        devCost: 3400,
        devWeeks: 1.6,
        score: 74,
        desc: 'Оптична стабілізація та якісна нічна зйомка.'
      },
      {
        id: 'cam_108mp',
        name: '108 МП Перископ',
        tier: 4,
        unlockedByDefault: false,
        rpCost: 145,
        unlockCash: 50000,
        unitCost: 98,
        devCost: 7000,
        devWeeks: 2.1,
        score: 92,
        desc: '5-кратний оптичний зум і деталізація професійного рівня.'
      },
      {
        id: 'cam_200mp',
        name: '200 МП Pro Cinema',
        tier: 5,
        unlockedByDefault: false,
        rpCost: 255,
        unlockCash: 115000,
        unitCost: 148,
        devCost: 14000,
        devWeeks: 2.7,
        score: 100,
        desc: 'Дюймовий сенсор, 8K-відео та кінематографічний динамічний діапазон.'
      }
    ],

    battery: [
      {
        id: 'bat_2600',
        name: '2600 мА·год',
        tier: 1,
        unlockedByDefault: true,
        rpCost: 0,
        unlockCash: 0,
        unitCost: 12,
        devCost: 400,
        devWeeks: 0.8,
        score: 24,
        desc: 'Стандартний акумулятор на один робочий день.'
      },
      {
        id: 'bat_3800',
        name: '3800 мА·год Швидка зарядка',
        tier: 2,
        unlockedByDefault: false,
        rpCost: 18,
        unlockCash: 3000,
        unitCost: 24,
        devCost: 1100,
        devWeeks: 1.1,
        score: 50,
        desc: 'Швидке поповнення заряду до 50% за 25 хвилин.'
      },
      {
        id: 'bat_4800',
        name: '4800 мА·год + Бездротова',
        tier: 3,
        unlockedByDefault: false,
        rpCost: 58,
        unlockCash: 14000,
        unitCost: 42,
        devCost: 2600,
        devWeeks: 1.5,
        score: 76,
        desc: 'Впевнені півтора дня автономності та бездротова зарядка.'
      },
      {
        id: 'bat_5500',
        name: '5500 мА·год Кремній-вуглецева',
        tier: 4,
        unlockedByDefault: false,
        rpCost: 135,
        unlockCash: 45000,
        unitCost: 68,
        devCost: 5500,
        devWeeks: 1.9,
        score: 98,
        desc: 'Висока щільність енергії в тонкому корпусі та 100W зарядка.'
      }
    ]
  },

  FEATURES: [
    {
      id: 'feat_fp',
      name: 'Сканер відбитків',
      unlockedByDefault: true,
      rpCost: 0,
      unlockCash: 0,
      unitCost: 8,
      devCost: 400,
      score: 16,
      desc: 'Швидке розблокування дотиком.'
    },
    {
      id: 'feat_nfc',
      name: 'NFC оплата',
      unlockedByDefault: false,
      rpCost: 15,
      unlockCash: 2500,
      unitCost: 7,
      devCost: 600,
      score: 18,
      desc: 'Безконтактні платежі смартфоном.'
    },
    {
      id: 'feat_stereo',
      name: 'Стереодинаміки',
      unlockedByDefault: false,
      rpCost: 20,
      unlockCash: 3000,
      unitCost: 10,
      devCost: 700,
      score: 16,
      desc: 'Об’ємний звук для музики та ігор.'
    },
    {
      id: 'feat_ip68',
      name: 'Водозахист IP68',
      unlockedByDefault: false,
      rpCost: 45,
      unlockCash: 10000,
      unitCost: 18,
      devCost: 1800,
      score: 22,
      desc: 'Захист від води та пилу на глибині до 1.5 м.'
    },
    {
      id: 'feat_5g',
      name: '5G модем',
      unlockedByDefault: false,
      rpCost: 68,
      unlockCash: 18000,
      unitCost: 24,
      devCost: 2400,
      score: 24,
      desc: 'Надшвидкий мобільний інтернет нового покоління.'
    },
    {
      id: 'feat_ai',
      name: 'ШІ-асистент',
      unlockedByDefault: false,
      rpCost: 110,
      unlockCash: 32000,
      unitCost: 15,
      devCost: 3500,
      score: 26,
      desc: 'Розумна обробка тексту, переклад і покращення фото.'
    },
    {
      id: 'feat_sat',
      name: 'Супутниковий зв’язок',
      unlockedByDefault: false,
      rpCost: 180,
      unlockCash: 65000,
      unitCost: 32,
      devCost: 6000,
      score: 28,
      desc: 'Екстрені повідомлення навіть без покриття мережі.'
    }
  ],

  BODY_COLORS: [
    { id: 'obsidian', name: 'Графітовий чорний', hex: '#262b33', darkHex: '#15191f', highlightHex: '#4b5563' },
    { id: 'silver', name: 'Сріблястий', hex: '#d8dee6', darkHex: '#9aa5b4', highlightHex: '#ffffff' },
    { id: 'cobalt', name: 'Глибокий синій', hex: '#1e40af', darkHex: '#172554', highlightHex: '#60a5fa' },
    { id: 'sage', name: 'Шавлієвий зелений', hex: '#3f6251', darkHex: '#263d32', highlightHex: '#6ee7b7' },
    { id: 'sand', name: 'Титановий беж', hex: '#c8bfb0', darkHex: '#8c8375', highlightHex: '#f3efe6' },
    { id: 'burgundy', name: 'Бордовий', hex: '#7f1d1d', darkHex: '#450a0a', highlightHex: '#f87171' },
    { id: 'sky', name: 'Небесно-блакитний', hex: '#60a5fa', darkHex: '#2563eb', highlightHex: '#dbeafe' }
  ],

  CAMERA_LAYOUTS: [
    { id: 'single', name: '1 об’єктив', lensCount: 1 },
    { id: 'dual', name: '2 вертикально', lensCount: 2 },
    { id: 'triple', name: '3 квадратом', lensCount: 3 },
    { id: 'bar', name: 'Панель 4', lensCount: 4 }
  ],

  MARKETING_CAMPAIGNS: [
    { id: 'none', name: 'Без реклами', cost: 0, hype: 0, demandMult: 1.0, desc: 'Покладаємось лише на огляди та фанатів.' },
    { id: 'social', name: 'Таргет у соцмережах', cost: 2000, hype: 18, demandMult: 1.25, desc: '+25% стартового попиту' },
    { id: 'bloggers', name: 'Техноблогери', cost: 7500, hype: 42, demandMult: 1.55, desc: '+55% попиту та швидке зростання фанатів' },
    { id: 'billboards', name: 'Медіа та білборди', cost: 22000, hype: 75, demandMult: 1.95, desc: '+95% попиту в перші тижні' },
    { id: 'keynote', name: 'Глобальна презентація', cost: 65000, hype: 130, demandMult: 2.6, desc: '+160% попиту та потужний ефект бренду' }
  ],

  EMPLOYEE_ROLES: {
    engineer: {
      id: 'engineer',
      label: 'Інженер',
      color: '#2563eb',
      salaryRange: [750, 1450],
      hireCostBase: 1800,
      desc: 'Прискорює розробку, додає технічної якості та виправляє баги.'
    },
    designer: {
      id: 'designer',
      label: 'Дизайнер',
      color: '#d97706',
      salaryRange: [700, 1350],
      hireCostBase: 1700,
      desc: 'Підвищує оцінку дизайну, ергономіки та привабливості смартфонів.'
    },
    marketer: {
      id: 'marketer',
      label: 'Маркетолог',
      color: '#16a34a',
      salaryRange: [650, 1300],
      hireCostBase: 1600,
      desc: 'Збільшує щотижневі продажі та приплив нових фанатів.'
    },
    researcher: {
      id: 'researcher',
      label: 'Дослідник R&D',
      color: '#7c3aed',
      salaryRange: [850, 1650],
      hireCostBase: 2200,
      desc: 'Щотижня генерує додаткові очки досліджень (RP).'
    }
  },

  UKRAINIAN_NAMES: {
    first: [
      'Олександр', 'Максим', 'Дмитро', 'Андрій', 'Артем', 'Іван', 'Тарас', 'Богдан',
      'Олена', 'Анна', 'Марія', 'Катерина', 'Ірина', 'Софія', 'Наталія', 'Вікторія'
    ],
    last: [
      'Коваленко', 'Бондаренко', 'Ткаченко', 'Мельник', 'Шевченко', 'Кравченко',
      'Олійник', 'Савченко', 'Лисенко', 'Романенко', 'Мороз', 'Павленко', 'Гриценко'
    ]
  },

  COMPETITORS: [
    { id: 'fruittech', name: 'FruitTech', color: '#334155', baseShare: 28, prefixes: ['FruitPhone', 'iFruit'] },
    { id: 'samsong', name: 'Samsong', color: '#2563eb', baseShare: 31, prefixes: ['Galaxy S', 'Galaxy A'] },
    { id: 'miwave', name: 'MiWave', color: '#ea580c', baseShare: 24, prefixes: ['MiNote', 'Wave Pro'] },
    { id: 'pixa', name: 'Pixa', color: '#16a34a', baseShare: 17, prefixes: ['Pixa', 'Pixa Lite'] }
  ],

  TRENDS: [
    {
      id: 'balanced',
      name: 'Збалансований попит',
      desc: 'Усі сегменти ринку зростають рівномірно.',
      boosts: { budget: 1.0, midrange: 1.0, flagship: 1.0, gaming: 1.0, camera: 1.0 }
    },
    {
      id: 'camera_boom',
      name: 'Бум мобільної фотографії',
      desc: 'Покупці шукають найкращі камери та камерофони.',
      boosts: { budget: 0.9, midrange: 1.05, flagship: 1.1, gaming: 0.9, camera: 1.45 }
    },
    {
      id: 'mobile_esports',
      name: 'Хвиля мобільного геймінгу',
      desc: 'Підвищений попит на потужні процесори та ігрові моделі.',
      boosts: { budget: 0.95, midrange: 1.05, flagship: 1.05, gaming: 1.45, camera: 0.9 }
    },
    {
      id: 'value_wave',
      name: 'Економічний прагматизм',
      desc: 'Споживачі надають перевагу бюджетному та середньому класу.',
      boosts: { budget: 1.38, midrange: 1.22, flagship: 0.78, gaming: 0.9, camera: 0.92 }
    },
    {
      id: 'luxury_cycle',
      name: 'Сезон оновлення флагманів',
      desc: 'Високий попит на преміальні смартфони й нові технології.',
      boosts: { budget: 0.85, midrange: 1.0, flagship: 1.42, gaming: 1.1, camera: 1.2 }
    }
  ],

  EVENTS: [
    {
      id: 'chip_shortage',
      title: 'Дефіцит напівпровідників',
      desc: 'Через перевантаження фабрик у постачальників бракує процесорів. Вам пропонують термінову партію з націнкою або затримку.',
      choices: [
        { label: 'Викупити резервну партію (-$4,500)', hint: '+12 до репутації, стабільні продажі', effect: { cash: -4500, rep: 12, fans: 40 } },
        { label: 'Почекати стандартну поставку', hint: '-10% тимчасового хайпу активних моделей', effect: { hypeMult: 0.85, rep: -3 } }
      ]
    },
    {
      id: 'viral_review',
      title: 'Вірусний відеоогляд',
      desc: 'Відомий техноблогер несподівано зняв чесний огляд вашого бренду і відзначив високу якість збірки.',
      choices: [
        { label: 'Підтримати промокодами для глядачів (-$2,000)', hint: '+160 фанатів, +10 репутації', effect: { cash: -2000, fans: 160, rep: 10, hypeAdd: 25 } },
        { label: 'Подякувати публічно без витрат', hint: '+75 фанатів, +4 репутації', effect: { fans: 75, rep: 4 } }
      ]
    },
    {
      id: 'rnd_grant',
      title: 'Технологічний грант',
      desc: 'Інноваційний фонд готовий підтримати українських розробників мобільних технологій.',
      choices: [
        { label: 'Спрямувати грант у R&D', hint: '+35 RP для досліджень', effect: { rp: 35 } },
        { label: 'Взяти фінансову компенсацію', hint: '+$6,000 на рахунок компанії', effect: { cash: 6000 } }
      ]
    },
    {
      id: 'carrier_deal',
      title: 'Пропозиція від мобільного оператора',
      desc: 'Великий оператор хоче продавати ваші смартфони в мережі фірмових магазинів по всій країні.',
      choices: [
        { label: 'Підписати партнерство (-$5,000 на логістику)', hint: '+180 фанатів, +35 хайпу активним моделям', effect: { cash: -5000, fans: 180, hypeAdd: 35, rep: 8 } },
        { label: 'Зосередитись на онлайн-продажах', hint: '+$1,500 економії маркетингу', effect: { cash: 1500 } }
      ]
    },
    {
      id: 'design_award',
      title: 'Номінація на премію дизайну',
      desc: 'Вашу студію запросили на щорічну виставку промислового дизайну смартфонів.',
      choices: [
        { label: 'Взяти участь зі стендом (-$3,000)', hint: '+15 репутації, +110 фанатів', effect: { cash: -3000, rep: 15, fans: 110 } },
        { label: 'Відправити лише цифрове портфоліо', hint: '+5 репутації, +10 RP', effect: { rep: 5, rp: 10 } }
      ]
    },
    {
      id: 'battery_audit',
      title: 'Позапланова перевірка акумуляторів',
      desc: 'Інженери помітили незначний нагрів під час швидкої зарядки в одній із тестових партій.',
      choices: [
        { label: 'Випустити оновлення контролера (-$2,500)', hint: '+8 репутації, довіра покупців зростає', effect: { cash: -2500, rep: 8, fans: 30 } },
        { label: 'Залишити без змін (ризик)', hint: '-8 репутації', effect: { rep: -8 } }
      ]
    }
  ],

  CRITICS: ['ТехноОгляд', 'ГаджетUA', 'МобілЕксперт', 'СмартТест'],

  MODEL_NAME_PREFIXES: ['One', 'Air', 'Pulse', 'Edge', 'Spark', 'Core', 'Aura', 'Prime', 'Vibe', 'Apex'],
  MODEL_NAME_SUFFIXES: ['', 'Pro', 'Max', 'Lite', 'Plus', 'Ultra', 'SE', '2', '3', 'X'],

  LOGO_SHAPES: [
    { id: 'rounded', name: 'Квадрат' },
    { id: 'circle', name: 'Коло' },
    { id: 'hex', name: 'Шестикутник' },
    { id: 'shield', name: 'Щит' }
  ],

  LOGO_ICONS: [
    { id: 'spark', name: 'Зірка' },
    { id: 'bolt', name: 'Блискавка' },
    { id: 'diamond', name: 'Діамант' },
    { id: 'crown', name: 'Корона' },
    { id: 'wave', name: 'Хвиля' },
    { id: 'orbit', name: 'Орбіта' },
    { id: 'leaf', name: 'Лист' },
    { id: 'cube', name: 'Куб' },
    { id: 'none', name: 'Лише текст' }
  ],

  LOGO_PRESETS: [
    { id: 'preset_spark', name: 'Іскра', kind: 'vector', shape: 'rounded', bgColor: '#2563eb', fgColor: '#ffffff', icon: 'spark', text: '' },
    { id: 'preset_bolt', name: 'Імпульс', kind: 'vector', shape: 'rounded', bgColor: '#dc2626', fgColor: '#ffffff', icon: 'bolt', text: '' },
    { id: 'preset_diamond', name: 'Кристал', kind: 'vector', shape: 'hex', bgColor: '#4f46e5', fgColor: '#ffffff', icon: 'diamond', text: '' },
    { id: 'preset_crown', name: 'Преміум', kind: 'vector', shape: 'shield', bgColor: '#d97706', fgColor: '#ffffff', icon: 'crown', text: '' },
    { id: 'preset_wave', name: 'Хвиля', kind: 'vector', shape: 'circle', bgColor: '#0284c7', fgColor: '#ffffff', icon: 'wave', text: '' },
    { id: 'preset_orbit', name: 'Орбіта', kind: 'vector', shape: 'circle', bgColor: '#334155', fgColor: '#38bdf8', icon: 'orbit', text: '' },
    { id: 'preset_leaf', name: 'Еко', kind: 'vector', shape: 'rounded', bgColor: '#16a34a', fgColor: '#ffffff', icon: 'leaf', text: '' },
    { id: 'preset_cube', name: 'Куб', kind: 'vector', shape: 'hex', bgColor: '#7c3aed', fgColor: '#ffffff', icon: 'cube', text: '' }
  ],

  BOX_STYLES: [
    { id: 'minimal', name: 'Мінімалізм', baseCost: 3, ratingBonus: 0.1, hypeBonus: 2, desc: 'Лаконічна сучасна коробка без зайвих деталей.' },
    { id: 'eco', name: 'Еко-крафт', baseCost: 2, ratingBonus: 0.15, hypeBonus: 4, desc: 'Компактна перероблена упаковка з еко-маркуванням.' },
    { id: 'luxury', name: 'Преміум фольга', baseCost: 8, ratingBonus: 0.35, hypeBonus: 10, desc: 'Товста преміальна коробка із золотистою рамкою.' },
    { id: 'gaming', name: 'Ігрова', baseCost: 6, ratingBonus: 0.25, hypeBonus: 8, desc: 'Агресивний кіберспортивний дизайн із фірмовими смугами.' }
  ],

  BOX_COVERS: [
    { id: 'phone', name: 'Силует пристрою' },
    { id: 'logo', name: 'Великий логотип' },
    { id: 'text', name: 'Мінімал-текст' }
  ],

  DEVICE_TYPES: [
    {
      id: 'phone',
      name: 'Смартфон',
      icon: '📱',
      coverLabel: 'SMARTPHONE',
      unlockedByDefault: true,
      rpCost: 0,
      unlockCash: 0,
      unitCostMult: 1.0,
      priceMult: 1.0,
      devCostMult: 1.0,
      devWeeksMult: 1.0,
      demandMult: 1.0,
      hasCameraLayout: true,
      desc: 'Класичні мобільні телефони для масового ринку.',
      prefixes: ['One', 'Air', 'Pulse', 'Edge', 'Spark', 'Core', 'Aura', 'Prime']
    },
    {
      id: 'tablet',
      name: 'Планшет',
      icon: '📲',
      coverLabel: 'TABLET',
      unlockedByDefault: false,
      rpCost: 15,
      unlockCash: 4000,
      unitCostMult: 1.35,
      priceMult: 1.4,
      devCostMult: 1.15,
      devWeeksMult: 1.1,
      demandMult: 0.72,
      hasCameraLayout: true,
      desc: 'Великі сенсорні планшети для роботи, навчання та мультимедіа.',
      prefixes: ['Pad', 'Tab', 'Slate', 'Canvas', 'NotePad']
    },
    {
      id: 'headset',
      name: 'Гарнітура',
      icon: '🎧',
      coverLabel: 'HEADSET',
      unlockedByDefault: false,
      rpCost: 15,
      unlockCash: 4500,
      unitCostMult: 0.7,
      priceMult: 0.78,
      devCostMult: 0.85,
      devWeeksMult: 0.85,
      demandMult: 1.15,
      hasCameraLayout: false,
      desc: 'Бездротові навушники й ігрові гарнітури з об’ємним звуком.',
      prefixes: ['Pods', 'Sound', 'Wave', 'Pulse Audio', 'AirMax']
    },
    {
      id: 'monitor',
      name: 'Монітор',
      icon: '🖵',
      coverLabel: 'MONITOR',
      unlockedByDefault: false,
      rpCost: 20,
      unlockCash: 6000,
      unitCostMult: 1.45,
      priceMult: 1.5,
      devCostMult: 1.1,
      devWeeksMult: 1.05,
      demandMult: 0.65,
      hasCameraLayout: false,
      desc: 'Професійні та ігрові дисплеї з високою частотою оновлення.',
      prefixes: ['View', 'Vision', 'Display', 'UltraWide', 'Screen']
    },
    {
      id: 'laptop',
      name: 'Ноутбук',
      icon: '💻',
      coverLabel: 'LAPTOP',
      unlockedByDefault: false,
      rpCost: 25,
      unlockCash: 8000,
      unitCostMult: 2.35,
      priceMult: 2.5,
      devCostMult: 1.45,
      devWeeksMult: 1.35,
      demandMult: 0.62,
      hasCameraLayout: false,
      desc: 'Тонкі ультрабуки й потужні ігрові ноутбуки.',
      prefixes: ['Book', 'AirBook', 'Blade', 'ThinkPro', 'ZenBook']
    },
    {
      id: 'pc',
      name: 'Комп’ютер',
      icon: '🖥️',
      coverLabel: 'DESKTOP PC',
      unlockedByDefault: false,
      rpCost: 30,
      unlockCash: 10000,
      unitCostMult: 2.6,
      priceMult: 2.8,
      devCostMult: 1.5,
      devWeeksMult: 1.4,
      demandMult: 0.52,
      hasCameraLayout: false,
      desc: 'Високопродуктивні настільні ПК та робочі станції.',
      prefixes: ['Station', 'Tower', 'Rig', 'CorePC', 'WorkPro']
    },
    {
      id: 'tv',
      name: 'Телевізор',
      icon: '📺',
      coverLabel: 'SMART TV',
      unlockedByDefault: false,
      rpCost: 35,
      unlockCash: 12000,
      unitCostMult: 2.2,
      priceMult: 2.35,
      devCostMult: 1.35,
      devWeeksMult: 1.25,
      demandMult: 0.55,
      hasCameraLayout: false,
      desc: 'Великі 4K/8K Smart-телевізори для вітальні.',
      prefixes: ['Cinema TV', 'SmartTV', 'Vision OLED', 'HomeTV', 'Frame']
    },
    {
      id: 'console',
      name: 'Консоль',
      icon: '🎮',
      coverLabel: 'CONSOLE',
      unlockedByDefault: false,
      rpCost: 45,
      unlockCash: 18000,
      unitCostMult: 1.75,
      priceMult: 1.85,
      devCostMult: 1.6,
      devWeeksMult: 1.45,
      demandMult: 0.7,
      hasCameraLayout: false,
      desc: 'Домашні та портативні ігрові консолі нового покоління.',
      prefixes: ['PlayBox', 'GameCore', 'NovaStation', 'SwitchX', 'Arcade']
    }
  ],

  BOX_COLORS: [
    { id: 'white', name: 'Матово-біла', hex: '#f8fafc' },
    { id: 'black', name: 'Глибока чорна', hex: '#18181b' },
    { id: 'slate', name: 'Графітова', hex: '#334155' },
    { id: 'kraft', name: 'Крафт-картон', hex: '#d6b88d' },
    { id: 'navy', name: 'Темно-синя', hex: '#1e3a8a' },
    { id: 'emerald', name: 'Смарагдова', hex: '#065f46' },
    { id: 'crimson', name: 'Рубінова', hex: '#991b1b' },
    { id: 'gold', name: 'Золотава', hex: '#b45309' }
  ],

  BOX_EXTRAS: [
    { id: 'cable', name: 'Кабель USB-C', unitCost: 2, ratingBonus: 0.05, hypeBonus: 0, fanBonus: 2, defaultIncluded: true },
    { id: 'charger', name: 'Блок зарядки', unitCost: 7, ratingBonus: 0.25, hypeBonus: 5, fanBonus: 10, defaultIncluded: false },
    { id: 'case', name: 'Чохол у комплекті', unitCost: 3, ratingBonus: 0.15, hypeBonus: 3, fanBonus: 6, defaultIncluded: false },
    { id: 'earbuds', name: 'Навушники', unitCost: 9, ratingBonus: 0.25, hypeBonus: 9, fanBonus: 8, defaultIncluded: false },
    { id: 'stickers', name: 'Фірмові стікери', unitCost: 1, ratingBonus: 0.05, hypeBonus: 2, fanBonus: 5, defaultIncluded: false },
    { id: 'vip_card', name: 'VIP-картка власника', unitCost: 4, ratingBonus: 0.1, hypeBonus: 6, fanBonus: 7, defaultIncluded: false }
  ],

  OFFICIAL_STORES: [
    {
      id: 'online_store',
      name: 'Офіційний інтернет-магазин',
      icon: '🌐',
      style: 'online',
      minRep: 0,
      openCost: 5000,
      weeklyUpkeep: 250,
      salesBoostPct: 10,
      marginBonus: 4,
      weeklyFans: 8,
      repBonus: 2,
      desc: 'Прямі продажі без посередників по всій країні.'
    },
    {
      id: 'kyiv_boutique',
      name: 'Фірмовий салон у Києві',
      icon: '🇺🇦',
      style: 'boutique',
      minRep: 15,
      openCost: 14000,
      weeklyUpkeep: 750,
      salesBoostPct: 16,
      marginBonus: 6,
      weeklyFans: 16,
      repBonus: 4,
      desc: 'Затишний шоурум у центрі столиці з тестовими стендами.'
    },
    {
      id: 'warsaw_store',
      name: 'Магазин у Варшаві (ЄС)',
      icon: '🇵🇱',
      style: 'mall',
      minRep: 25,
      openCost: 28000,
      weeklyUpkeep: 1400,
      salesBoostPct: 22,
      marginBonus: 8,
      weeklyFans: 28,
      repBonus: 5,
      desc: 'Вихід на ринок Центральної Європи у топовому ТРЦ.'
    },
    {
      id: 'london_flagship',
      name: 'Флагман у Лондоні',
      icon: '🇬🇧',
      style: 'flagship',
      minRep: 40,
      openCost: 65000,
      weeklyUpkeep: 3000,
      salesBoostPct: 32,
      marginBonus: 12,
      weeklyFans: 48,
      repBonus: 8,
      desc: 'Скляний двоповерховий флагман на головній торговій вулиці.'
    },
    {
      id: 'nyc_cube',
      name: 'Скляний куб у Нью-Йорку',
      icon: '🇺🇸',
      style: 'cube',
      minRep: 55,
      openCost: 130000,
      weeklyUpkeep: 5800,
      salesBoostPct: 45,
      marginBonus: 16,
      weeklyFans: 80,
      repBonus: 10,
      desc: 'Культовий цілодобовий простір бренду на П’ятій авеню.'
    },
    {
      id: 'tokyo_tower',
      name: 'Техно-центр у Токіо',
      icon: '🇯🇵',
      style: 'neon',
      minRep: 68,
      openCost: 190000,
      weeklyUpkeep: 8200,
      salesBoostPct: 55,
      marginBonus: 20,
      weeklyFans: 110,
      repBonus: 12,
      desc: 'Футуристичний шоурум у Сібуї з кібер-вітринами та ігровою зоною.'
    },
    {
      id: 'dubai_palace',
      name: 'Люкс-галерея в Дубаї',
      icon: '🇦🇪',
      style: 'luxury',
      minRep: 80,
      openCost: 320000,
      weeklyUpkeep: 13500,
      salesBoostPct: 75,
      marginBonus: 28,
      weeklyFans: 160,
      repBonus: 15,
      desc: 'Найпрестижніший мега-магазин світу для VIP-покупців.'
    }
  ],

  WORLD_OFFICE_TYPES: [
    {
      id: 'branch',
      name: 'Представництво',
      icon: '🏢',
      openCost: 8000,
      weeklyRent: 500,
      extraStaff: 2,
      salesBoostPct: 6,
      rpBonus: 1.0,
      devSpeedBonus: 0.12,
      repBonus: 2,
      desc: 'Локальний офіс для виходу на ринок країни та найму спеціалістів.'
    },
    {
      id: 'rd_hub',
      name: 'R&D-центр',
      icon: '🔬',
      openCost: 24000,
      weeklyRent: 1400,
      extraStaff: 4,
      salesBoostPct: 8,
      rpBonus: 3.5,
      devSpeedBonus: 0.25,
      repBonus: 4,
      desc: 'Інженерний центр, що прискорює розробку та приносить багато RP.'
    },
    {
      id: 'regional_hq',
      name: 'Регіональний кампус',
      icon: '🌐',
      openCost: 65000,
      weeklyRent: 3200,
      extraStaff: 6,
      salesBoostPct: 16,
      rpBonus: 5.0,
      devSpeedBonus: 0.40,
      repBonus: 7,
      desc: 'Великий міжнародний офіс із максимальним впливом на регіон.'
    }
  ],

  WORLD_COUNTRY_PRESETS: [
    { name: 'Україна', x: 0.565, y: 0.295 },
    { name: 'Польща', x: 0.532, y: 0.280 },
    { name: 'Німеччина', x: 0.506, y: 0.285 },
    { name: 'Велика Британія', x: 0.470, y: 0.270 },
    { name: 'США', x: 0.215, y: 0.355 },
    { name: 'Канада', x: 0.220, y: 0.235 },
    { name: 'Бразилія', x: 0.335, y: 0.655 },
    { name: 'ОАЕ', x: 0.625, y: 0.445 },
    { name: 'Індія', x: 0.695, y: 0.470 },
    { name: 'Китай', x: 0.770, y: 0.375 },
    { name: 'Південна Корея', x: 0.822, y: 0.365 },
    { name: 'Японія', x: 0.855, y: 0.370 },
    { name: 'Австралія', x: 0.840, y: 0.745 }
  ],

  NEWS_OUTLETS: [
    'TechUA',
    'GlobalTech Daily',
    'GadgetReview',
    'БізнесВісник',
    'Digital Pulse'
  ],

  NEWS_CATEGORIES: [
    { id: 'all', label: 'Усі', badgeClass: 'badge-info' },
    { id: 'release', label: '🔥 Релізи', badgeClass: 'badge-good' },
    { id: 'market', label: '📈 Ринок', badgeClass: 'badge-info' },
    { id: 'competitor', label: '⚔️ Конкуренти', badgeClass: 'badge-warn' },
    { id: 'company', label: '🏢 Компанія', badgeClass: 'badge-good' },
    { id: 'world', label: '🌍 Світ', badgeClass: 'badge-info' }
  ],

  INDUSTRY_NEWS_POOL: [
    {
      category: 'market',
      headline: 'Аналітики прогнозують бум преміальних екранів у {{year}} році',
      body: 'Попит на пристрої з OLED та високою частотою оновлення швидко зростає серед покупців.',
      impact: 'Огляд ринку'
    },
    {
      category: 'market',
      headline: 'Споживачі дедалі частіше звертають увагу на автономність гаджетів',
      body: 'Опитування показують, що ємність батареї та оптимізація виходять на перше місце при купівлі.',
      impact: 'Тренд покупців'
    },
    {
      category: 'market',
      headline: 'Світові постачальники чіпів знизили ціни на масові комплектуючі',
      body: 'Це відкриває виробникам шлях до кращої маржі в бюджетному та середньому сегментах.',
      impact: '+2 RP для R&D',
      effect: { rp: 2 }
    },
    {
      category: 'market',
      headline: 'Популярність ігрової та мультимедійної техніки б’є рекорди',
      body: 'Гравці активно оновлюють монітори, консолі, гарнітури та смартфони.',
      impact: 'Ринкова аналітика'
    },
    {
      category: 'market',
      headline: 'Міжнародна техновиставка привернула мільйони глядачів онлайн',
      body: 'Експерти відзначили ріст інтересу до екологічних коробок та кастомного дизайну пристроїв.',
      impact: '+6 фанатів',
      effect: { fans: 6 }
    },
    {
      category: 'competitor',
      headline: '{{comp}} отримала хвилю скарг через перегрів {{compModel}}',
      body: 'Користувачі критикують систему охолодження нової лінійки конкурента, що послабило їхні позиції.',
      impact: 'Конкурент ослаб',
      effect: { compStrength: -1.2 }
    },
    {
      category: 'competitor',
      headline: '{{comp}} інвестувала мільйони в агресивну рекламу {{compModel}}',
      body: 'Гігант ринку намагається утримати частку за рахунок масштабних білбордів та інтеграцій.',
      impact: 'Конкуренція зросла',
      effect: { compStrength: 1.0 }
    },
    {
      category: 'competitor',
      headline: 'Експерти назвали ціну на {{compModel}} від {{comp}} завищеною',
      body: 'Оглядачі радять покупцям придивитися до альтернатив із кращим балансом ціни та якості.',
      impact: 'Шанс для конкурентів'
    },
    {
      category: 'company',
      headline: 'Журналісти завітали до штаб-квартири {{company}} у країні {{hqCountry}}',
      body: 'У репортажі відзначили темп розвитку компанії та сміливі інженерні ідеї команди.',
      impact: '+8 фанатів',
      effect: { fans: 8 }
    },
    {
      category: 'company',
      condition: 'hasActiveModel',
      headline: 'Відеоогляд {{model}} від {{company}} зібрав сотні тисяч переглядів',
      body: 'Блогери хвалять зовнішній вигляд і коробку пристрою, підігріваючи інтерес покупців.',
      impact: '+6 хайпу моделі',
      effect: { hype: 6 }
    },
    {
      category: 'company',
      condition: 'hasActiveModel',
      headline: 'Покупці активно обговорюють {{model}} у техноспільнотах',
      body: 'Обговорення фірмового стилю та характеристик створює стабільний потік нових прихильників бренду.',
      impact: '+10 фанатів',
      effect: { fans: 10 }
    },
    {
      category: 'company',
      condition: 'hasStore',
      headline: 'Біля входу у «{{store}}» утворилася черга фанатів {{company}}',
      body: 'Власний роздріб дає змогу покупцям протестувати пристрої наживо й купити їх напряму.',
      impact: '+12 фанатів',
      effect: { fans: 12 }
    },
    {
      category: 'world',
      condition: 'hasWorldOffice',
      headline: 'Офіс {{company}} у країні {{officeCountry}} став локальною сенсацією',
      body: 'Місцеві техномедіа позитивно оцінили відкриття робочих місць та присутність бренду в регіоні.',
      impact: '+1 репутація',
      effect: { rep: 1 }
    },
    {
      category: 'world',
      headline: 'Технологічні стартапи з регіону {{hqCountry}} набирають ваги у світі',
      body: 'Міжнародні інвестори відзначають зростання конкурентоспроможності незалежних виробників техніки.',
      impact: '+1 репутація',
      effect: { rep: 1 }
    }
  ],

  ALLIANCE_ICONS: ['🛡️', '⚡', '🚀', '👑', '🌐', '🔥'],

  ALLIANCE_FOCUSES: [
    {
      id: 'rd',
      name: '🔬 Науковий альянс',
      desc: 'Прискорює дослідження: +2.0 RP/тиж базово +0.8 RP за кожного учасника.'
    },
    {
      id: 'sales',
      name: '📈 Торговий альянс',
      desc: 'Спільний маркетинг: +8% продажів базово +4% за кожного учасника.'
    },
    {
      id: 'supply',
      name: '🏭 Виробничий альянс',
      desc: 'Спільні закупівлі: -8% собівартості комплектуючих і -2% за кожного учасника.'
    }
  ]
};
