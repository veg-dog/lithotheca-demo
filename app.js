/* ==========================================================================
   1 in 4.6 Billion v2.0 — Event-Delegated, Accessible, Hardened Game Engine
   ========================================================================== */

(function () {
  const PROVS = window.GEO_PROVINCES;
  const DATA = window.GEO_DATA;
  const ART = window.GEO_ART;
  const OPTICS = window.GEO_OPTICS;
  const SAVE_KEY = 'geo_cards_atlas_v2';
  const SAVE_VERSION = 2;
  const PAGE_SIZE = 40;
  const SAFE_UID_RE = /^[a-z0-9_-]{2,32}$/i;
  const SAFE_SIG_RE = /^[0-9a-f]{8,24}$/i;

  const prefersReducedMotion = () =>
    !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  function clampInt(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, Math.floor(n)));
  }

  function defaultState() {
    const now = Date.now();
    return {
      version: SAVE_VERSION,
      lang: 'zh',
      theme: 'dark',
      sound: true,
      level: 1,
      exp: 0,
      coins: 800,
      coinsEarned: 800,
      shards: 10,
      pitySSR: 0,
      pityUR: 0,
      chests: 0,
      chestsOpened: 0,
      beacons: 1,
      expeditions: 0,
      microViews: 0,
      quizCorrect: 0,
      quizWindowResetAt: 0,
      quizUsedInWindow: 0,
      quizMistakes: [],
      quizMastered: [],
      craftedCount: 0,
      packsOpened: 0,
      packsBought: 0,
      totalSold: 0,
      marketClaims: 0,
      milestoneClaimed: {},
      importedCodes: [],
      nextFreeBasicAt: now + DATA.FREE_BASIC_COOLDOWN_SEC * 1000,
      nextFreeRotAt: now + DATA.FREE_ROT_COOLDOWN_SEC * 1000,
      nextStipendAt: now + 300 * 1000,
      flashBoughtCycle: -1,
      packs: {
        basic: 8,
        china: 1,
        soul: 1
      },
      selectedPack: 'basic',
      cards: [],
      trophies: [],
      giftsToday: { date: todayStr(), count: 0 }
    };
  }

  // Unified, XSS-safe state normalizer shared by loadState() and file import!
  function sanitizeCard(raw, seenUids) {
    if (!raw || typeof raw !== 'object') return null;
    const spec = DATA.SPECIMEN_BY_ID[raw.specId];
    if (!spec) return null;

    const rarity = DATA.RARITY_ORDER.includes(raw.rarity) ? raw.rarity : 'N';
    let uid = (typeof raw.uid === 'string' && SAFE_UID_RE.test(raw.uid) && !seenUids.has(raw.uid))
      ? raw.uid
      : DATA.makeSafeUid(raw.isGiftCode ? 'g' : 'c');
    seenUids.add(uid);

    const st = (raw.stats && typeof raw.stats === 'object') ? raw.stats : {};
    const stats = {
      hardness: clampInt(st.hardness, 10, 160, 60),
      depth: clampInt(st.depth, 10, 160, 60),
      age: clampInt(st.age, 10, 160, 60),
      luster: clampInt(st.luster, 10, 160, 60),
      rarity: clampInt(st.rarity, 10, 160, 60),
      science: clampInt(st.science, 10, 160, 60)
    };

    const talents = [];
    if (Array.isArray(raw.talents)) {
      for (let i = 0; i < raw.talents.length && talents.length < 6; i++) {
        const tl = raw.talents[i];
        if (tl && DATA.TALENTS[tl.id]) {
          const tier = DATA.RARITY_ORDER.includes(tl.tier) && tl.tier !== 'N' ? tl.tier : 'R';
          talents.push({ id: tl.id, tier });
        }
      }
    }

    const rIdx = DATA.RARITY_ORDER.indexOf(rarity);
    const totalStat = stats.hardness + stats.depth + stats.age + stats.luster + stats.rarity + stats.science;
    const computedPts = Math.round(totalStat / 3.7 + rIdx * 14 + talents.length * 4);
    const [minA, maxA] = spec.ageMa;
    const rawAge = Number(raw.ageMa);
    const ageMa = Number.isFinite(rawAge) ? Math.max(minA, Math.min(maxA, rawAge)) : minA;

    const cleanSoul = (typeof raw.soulName === 'string' && raw.soulName.trim())
      ? raw.soulName.trim().slice(0, 24)
      : null;

    const cardObj = {
      uid,
      specId: spec.id,
      prov: spec.prov,
      cat: spec.cat,
      rarity,
      pts: clampInt(raw.pts, 20, 400, computedPts),
      specNo: clampInt(raw.specNo, 1, DATA.TOTAL_ARCHIVE, 1000000),
      ageMa,
      stats,
      talents,
      seed: clampInt(raw.seed, 0, 3, 0),
      soulName: cleanSoul,
      isGiftCode: !!raw.isGiftCode,
      codeSig: (typeof raw.codeSig === 'string' && SAFE_SIG_RE.test(raw.codeSig)) ? raw.codeSig.toLowerCase() : null,
      fav: !!raw.fav,
      drawnAt: clampInt(raw.drawnAt, 0, 9999999999999, Date.now())
    };
    cardObj.price = DATA.computeCardPrice(cardObj);
    return cardObj;
  }

  function normalizeState(parsed) {
    const base = defaultState();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return base;

    const out = defaultState();
    out.version = SAVE_VERSION;
    out.lang = parsed.lang === 'en' ? 'en' : 'zh';
    out.theme = parsed.theme === 'light' ? 'light' : 'dark';
    out.sound = parsed.sound !== false;
    out.level = clampInt(parsed.level, 1, 999, 1);
    out.exp = clampInt(parsed.exp, 0, 10000, 0);
    out.coins = clampInt(parsed.coins, 0, 999999999, 800);
    out.coinsEarned = clampInt(parsed.coinsEarned, 0, 999999999, out.coins);
    out.shards = clampInt(parsed.shards, 0, 9999999, 10);
    out.pitySSR = clampInt(parsed.pitySSR, 0, DATA.PITY_SSR_LIMIT, 0);
    out.pityUR = clampInt(parsed.pityUR, 0, DATA.PITY_UR_LIMIT, 0);
    out.chests = clampInt(parsed.chests, 0, 99999, 0);
    out.chestsOpened = clampInt(parsed.chestsOpened, 0, 999999, 0);
    out.beacons = clampInt(parsed.beacons, 0, 99999, 1);
    out.expeditions = clampInt(parsed.expeditions, 0, 999999, 0);
    out.microViews = clampInt(parsed.microViews, 0, 999999, 0);
    out.quizCorrect = clampInt(parsed.quizCorrect, 0, 999999, 0);
    out.quizWindowResetAt = clampInt(parsed.quizWindowResetAt, 0, 9999999999999, 0);
    out.quizUsedInWindow = clampInt(parsed.quizUsedInWindow, 0, DATA.QUIZ_MAX_REWARDED, 0);
    out.quizMistakes = Array.isArray(parsed.quizMistakes)
      ? [...new Set(parsed.quizMistakes.filter(id => typeof id === 'string' && !!DATA.SPECIMEN_BY_ID[id]))]
      : [];
    out.quizMastered = Array.isArray(parsed.quizMastered)
      ? [...new Set(parsed.quizMastered.filter(id => typeof id === 'string' && !!DATA.SPECIMEN_BY_ID[id]))]
      : [];
    out.craftedCount = clampInt(parsed.craftedCount, 0, 999999, 0);
    out.packsOpened = clampInt(parsed.packsOpened, 0, 9999999, 0);
    out.packsBought = clampInt(parsed.packsBought, 0, 9999999, 0);
    out.totalSold = clampInt(parsed.totalSold, 0, 9999999, 0);
    out.marketClaims = clampInt(parsed.marketClaims, 0, 9999999, 0);
    out.nextFreeBasicAt = clampInt(parsed.nextFreeBasicAt, 0, 9999999999999, base.nextFreeBasicAt);
    out.nextFreeRotAt = clampInt(parsed.nextFreeRotAt, 0, 9999999999999, base.nextFreeRotAt);
    out.nextStipendAt = clampInt(parsed.nextStipendAt, 0, 9999999999999, base.nextStipendAt);
    out.flashBoughtCycle = clampInt(parsed.flashBoughtCycle, -1, 999999999, -1);

    // Safe plain-object milestoneClaimed (never null!)
    out.milestoneClaimed = {};
    if (parsed.milestoneClaimed && typeof parsed.milestoneClaimed === 'object' && !Array.isArray(parsed.milestoneClaimed)) {
      for (const mk of ['lv5', 'lv10', 'lv15']) {
        if (parsed.milestoneClaimed[mk]) out.milestoneClaimed[mk] = true;
      }
    }

    // Safe packs inventory
    out.packs = {};
    const srcPacks = (parsed.packs && typeof parsed.packs === 'object' && !Array.isArray(parsed.packs))
      ? parsed.packs
      : base.packs;
    for (const pk in DATA.PACKS) {
      out.packs[pk] = clampInt(srcPacks[pk], 0, 99999, 0);
    }
    out.selectedPack = DATA.PACKS[parsed.selectedPack] ? parsed.selectedPack : 'basic';

    // Safe trophies whitelist
    const validTrophies = new Set(DATA.TROPHIES.map(tr => tr.id));
    out.trophies = Array.isArray(parsed.trophies)
      ? [...new Set(parsed.trophies.filter(id => typeof id === 'string' && validTrophies.has(id)))]
      : [];

    // Safe imported share-code signatures
    out.importedCodes = Array.isArray(parsed.importedCodes)
      ? [...new Set(parsed.importedCodes.filter(sig => typeof sig === 'string' && SAFE_SIG_RE.test(sig)).map(s => s.toLowerCase()))]
      : [];

    // Safe sanitized cards
    const seenUids = new Set();
    out.cards = [];
    if (Array.isArray(parsed.cards)) {
      for (let i = 0; i < parsed.cards.length; i++) {
        const clean = sanitizeCard(parsed.cards[i], seenUids);
        if (clean) {
          out.cards.push(clean);
          if (clean.isGiftCode && clean.codeSig && !out.importedCodes.includes(clean.codeSig)) {
            out.importedCodes.push(clean.codeSig);
          }
        }
      }
    }

    if (parsed.giftsToday && typeof parsed.giftsToday === 'object' && parsed.giftsToday.date === todayStr()) {
      out.giftsToday = { date: todayStr(), count: clampInt(parsed.giftsToday.count, 0, 2, 0) };
    } else {
      out.giftsToday = { date: todayStr(), count: 0 };
    }

    return out;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultState();
      return normalizeState(JSON.parse(raw));
    } catch (e) {
      return defaultState();
    }
  }

  let state = loadState();
  document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
  function applyTheme() {
    if (document.body && document.body.setAttribute) {
      document.body.setAttribute('data-theme', state.theme === 'light' ? 'light' : 'dark');
    }
  }
  applyTheme();

  // Expose normalizeState on window.GEO_ENGINE_TEST for automated Node verification!
  window.GEO_ENGINE_HOOKS = { normalizeState };

  // ---------- Debounced Idle Save + Dirty-Flag Metrics Cache ----------
  let saveTimer = null;
  let metricsCache = null;
  let metricsDirty = true;
  const cardByUid = new Map();

  function rebuildUidIndex() {
    cardByUid.clear();
    for (let i = 0; i < state.cards.length; i++) {
      cardByUid.set(state.cards[i].uid, state.cards[i]);
    }
    metricsDirty = true;
  }
  rebuildUidIndex();

  function markCardsChanged() {
    metricsDirty = true;
    scheduleSave();
  }

  function getMetrics() {
    if (metricsDirty || !metricsCache) {
      metricsCache = DATA.computeCollectionMetrics(state.cards);
      metricsDirty = false;
    }
    return metricsCache;
  }

  function flushSave() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function scheduleSave() {
    if (saveTimer) return;
    saveTimer = setTimeout(flushSave, 120);
  }
  window.addEventListener('pagehide', flushSave);

  // ---------- Ephemeral UI State (Zero Global Lens Desync!) ----------
  let activeTab = 'home';
  let packSession = null;
  let isRipping = false;
  let lastFocusedEl = null;

  // Map state
  let mapRegime = 'all';
  let selectedProvId = '01';

  // Collection & Study state
  let colMode = 'dex'; // 'dex' | 'bag' | 'showcase'
  let studyMode = false;
  let colSearch = '';
  let colOptFilter = 'all'; // 'all' | 'transmitted' | 'reflected'
  let colFavOnly = false;
  let colCat = 'all';
  let colRarity = 'all';
  let colSort = 'newest';
  let colPage = 1;
  let quizReviewOnly = false;
  let activeCompareIdx = 0;

  // Market & Lab state
  const ROTATING_POOL = ['craton', 'subduction', 'collision', 'rift', 'basin', 'ocean', 'china', 'soul'];
  const FLASH_POOL = ['craton', 'subduction', 'collision', 'rift', 'basin', 'ocean', 'china'];
  let marketMode = 'shop'; // 'shop' | 'lab' | 'free'
  let labMissingOnly = true;

  function getCycleInfo() {
    const cycleMs = DATA.FREE_ROT_COOLDOWN_SEC * 1000;
    const now = Date.now();
    const cycleId = Math.floor(now / cycleMs);
    const secLeft = Math.max(1, Math.ceil(((cycleId + 1) * cycleMs - now) / 1000));
    let seed = (cycleId * 2654435761) >>> 0;
    const nextRand = () => {
      seed = (Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9E3779B9) >>> 0;
      return seed / 4294967296;
    };
    const flashPackId = FLASH_POOL[(nextRand() * FLASH_POOL.length) | 0];
    const copy = ROTATING_POOL.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = (nextRand() * (i + 1)) | 0;
      const tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
    }
    return { cycleId, secLeft, flashPackId, freeShelf: copy.slice(0, 2) };
  }

  // ---------- Helpers ----------
  function t(key, vars) {
    const dict = DATA.I18N[state.lang] || DATA.I18N.zh;
    let str = dict[key] || DATA.I18N.en[key] || key;
    if (vars) {
      for (const k in vars) {
        str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), vars[k]);
      }
    }
    return str;
  }

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function fmtPrice(val) { return DATA.formatPrice(val, state.lang); }
  function fmtMMSS(sec) {
    const s = Math.max(0, Math.ceil(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }
  function computeStipendAmount() {
    const m = getMetrics();
    return 60 + m.uniqueCount * 8 + m.provCount * 6;
  }
  function hasAnyFreeReady() {
    const now = Date.now();
    return now >= (state.nextFreeBasicAt || 0) ||
      now >= (state.nextFreeRotAt || 0) ||
      (state.level >= 5 && !state.milestoneClaimed.lv5) ||
      (state.level >= 10 && !state.milestoneClaimed.lv10) ||
      (state.level >= 15 && !state.milestoneClaimed.lv15);
  }

  // ---------- Web Audio Tactile Synth ----------
  let audioCtx = null;
  function getAudio() {
    if (!state.sound) return null;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return audioCtx;
    } catch (e) { return null; }
  }

  function playTone(freq, dur, type = 'sine', vol = 0.07, delay = 0) {
    const ctx = getAudio();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playRipSound() {
    const ctx = getAudio();
    if (!ctx) return;
    const len = (ctx.sampleRate * 0.2) | 0;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(5400, ctx.currentTime + 0.18);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.13, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    noise.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    noise.start();
  }

  function playRevealSound(rarity) {
    if (rarity === 'N') playTone(392, 0.12, 'triangle', 0.05);
    else if (rarity === 'R') { playTone(523.25, 0.14, 'triangle', 0.07); playTone(659.25, 0.18, 'triangle', 0.07, 0.06); }
    else if (rarity === 'SR') [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, 0.24, 'sine', 0.07, i * 0.05));
    else if (rarity === 'SSR') [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => playTone(f, 0.34, 'triangle', 0.08, i * 0.055));
    else if (rarity === 'UR') [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => playTone(f, 0.55, 'sine', 0.08, i * 0.06));
  }

  function playCoinSound() {
    playTone(987.77, 0.09, 'sine', 0.06);
    playTone(1318.51, 0.16, 'triangle', 0.07, 0.055);
  }

  function showToast(msg, variant = '') {
    const stack = document.getElementById('toastStack');
    const el = document.createElement('div');
    el.className = 'toast' + (variant ? ' ' + variant : '');
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.2s';
      setTimeout(() => el.remove(), 220);
    }, 2800);
  }

  function addCoins(amount) {
    const delta = Math.round(Number(amount) || 0);
    if (!delta) return;
    state.coins = Math.max(0, (state.coins || 0) + delta);
    if (delta > 0) state.coinsEarned = (state.coinsEarned || 0) + delta;
    scheduleSave();
  }

  function addShards(amount) {
    const delta = Math.round(Number(amount) || 0);
    if (!delta) return;
    state.shards = Math.max(0, (state.shards || 0) + delta);
    scheduleSave();
  }

  // ---------- Progression & O(1) Trophy Check ----------
  function addExp(amount) {
    if (!amount) return;
    state.exp += amount;
    let leveled = false;
    while (state.exp >= DATA.getExpCap(state.level)) {
      state.exp -= DATA.getExpCap(state.level);
      state.level += 1;
      state.chests += 1;
      const lvCoins = 140 + state.level * 20;
      addCoins(lvCoins);
      const gotBeacon = state.level % 2 === 0;
      if (gotBeacon) state.beacons = (state.beacons || 0) + 1;
      leveled = true;
      const beaconTxt = gotBeacon ? (state.lang === 'zh' ? '，+1 科考信标' : ', +1 Beacon') : '';
      showToast(t('toastLevelUp', { lv: state.level, coins: fmtPrice(lvCoins), beaconTxt }), 'gold');
    }
    if (leveled) [587.33, 739.99, 880, 1174.66].forEach((f, i) => playTone(f, 0.25, 'triangle', 0.07, i * 0.07));
  }

  function checkTrophies() {
    const m = getMetrics();
    let unlockedAny = false;
    for (let i = 0; i < DATA.TROPHIES.length; i++) {
      const tr = DATA.TROPHIES[i];
      if (!state.trophies.includes(tr.id) && tr.check(state, m)) {
        state.trophies.push(tr.id);
        unlockedAny = true;
        const coinReward = DATA.TROPHY_COINS[tr.tier] || 120;
        addCoins(coinReward);
        const name = state.lang === 'zh' ? tr.nameZh : tr.nameEn;
        showToast(t('toastTrophy', { name, exp: tr.exp, coins: fmtPrice(coinReward) }), 'green');
        addExp(tr.exp);
      }
    }
    if (unlockedAny) checkTrophies();
    scheduleSave();
  }

  // ---------- Accessible Modals + Custom Confirm Modal ----------
  function getFocusableElements(container) {
    return Array.from(container.querySelectorAll(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    ));
  }

  function showModal(html, isCardModal = false, extraClass = '') {
    const backdrop = document.getElementById('modalBackdrop');
    const box = document.getElementById('modalBox');
    if (!backdrop.classList.contains('open')) {
      lastFocusedEl = document.activeElement;
    }
    box.className = 'modal-box' + (isCardModal ? ' card-modal' : '') + (extraClass ? ' ' + extraClass : '');
    box.innerHTML = html;
    backdrop.classList.add('open');
    backdrop.setAttribute('aria-hidden', 'false');
    setTimeout(() => {
      const focusables = getFocusableElements(box);
      if (focusables.length) focusables[0].focus();
      else box.focus();
    }, 20);
  }

  function closeModal() {
    const backdrop = document.getElementById('modalBackdrop');
    if (!backdrop.classList.contains('open')) return;
    backdrop.classList.remove('open');
    backdrop.setAttribute('aria-hidden', 'true');
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function' && lastFocusedEl.isConnected) {
      lastFocusedEl.focus();
    }
    lastFocusedEl = null;
  }

  function openConfirmModal({ title, message, confirmLabel, onConfirm, onCancel, danger = true }) {
    showModal(`
      <div class="modal-title">${esc(title || t('confirmTitle'))}</div>
      <p class="modal-desc">${esc(message)}</p>
      <div class="modal-actions">
        <button class="secondary-btn" id="modalCancelBtn">${esc(t('cancelBtn'))}</button>
        <button class="${danger ? 'danger-btn' : 'primary-btn'}" id="modalConfirmBtn">${esc(confirmLabel || t('confirmBtn'))}</button>
      </div>
    `);
    document.getElementById('modalCancelBtn').onclick = () => {
      closeModal();
      if (onCancel) onCancel();
    };
    document.getElementById('modalConfirmBtn').onclick = () => {
      closeModal();
      onConfirm();
    };
  }

  // ---------- Economy Actions: Sell, Recycle, Craft, Stipend, Buy ----------
  function executeSellCard(card, isInsideModal) {
    const spec = DATA.getSpecimenById(card.specId);
    const name = state.lang === 'zh' ? spec.nameZh : spec.nameEn;
    const price = card.price || DATA.computeCardPrice(card);
    const shardGain = DATA.SHARD_YIELD[card.rarity] || 1;

    state.cards = state.cards.filter(c => c.uid !== card.uid);
    cardByUid.delete(card.uid);
    state.totalSold = (state.totalSold || 0) + 1;
    addCoins(price);
    addShards(shardGain);
    markCardsChanged();
    playCoinSound();
    showToast(t('soldToast', { name, price: fmtPrice(price), shards: shardGain }), 'gold');

    if (packSession) {
      if (packSession.mode === 'single' && packSession.cards[0] && packSession.cards[0].uid === card.uid) {
        packSession = null;
      } else if (packSession.mode === 'multi') {
        const idx = packSession.cards.findIndex(c => c.uid === card.uid);
        if (idx !== -1) {
          packSession.cards.splice(idx, 1);
          packSession.newFlags.splice(idx, 1);
          if (!packSession.cards.length) packSession = null;
        }
      }
    }
    if (isInsideModal) closeModal();
    checkTrophies();
    renderAll();
  }

  function sellCardByUid(uid, isInsideModal) {
    const card = cardByUid.get(uid);
    if (!card || card.fav || card.isGiftCode) return;
    const spec = DATA.getSpecimenById(card.specId);
    const name = state.lang === 'zh' ? spec.nameZh : spec.nameEn;
    const price = card.price || DATA.computeCardPrice(card);
    const shardGain = DATA.SHARD_YIELD[card.rarity] || 1;
    const m = getMetrics();

    if ((m.speciesCount[card.specId] || 0) <= 1) {
      openConfirmModal({
        title: t('confirmTitle'),
        message: t('sellLastConfirm', { name, price: fmtPrice(price), shards: shardGain }),
        confirmLabel: t('sellCardBtn', { price: fmtPrice(price), shards: shardGain }),
        danger: true,
        onConfirm: () => executeSellCard(card, false),
        onCancel: () => { if (isInsideModal) openCardModal(card); }
      });
      return;
    }
    executeSellCard(card, isInsideModal);
  }

  function recycleDuplicatesAction() {
    const m = getMetrics();
    if (m.duplicateCount <= 0) return;
    const dropSet = new Set(m.duplicateUids);
    const soldN = m.duplicateCount;
    const earned = m.duplicateValue;
    const shardGain = m.duplicateShards;

    state.cards = state.cards.filter(c => !dropSet.has(c.uid));
    for (let i = 0; i < m.duplicateUids.length; i++) cardByUid.delete(m.duplicateUids[i]);
    state.totalSold = (state.totalSold || 0) + soldN;
    addCoins(earned);
    addShards(shardGain);
    markCardsChanged();

    if (packSession && packSession.mode === 'multi') {
      const nextCards = [], nextFlags = [];
      for (let i = 0; i < packSession.cards.length; i++) {
        if (!dropSet.has(packSession.cards[i].uid)) {
          nextCards.push(packSession.cards[i]);
          nextFlags.push(packSession.newFlags[i]);
        }
      }
      packSession.cards = nextCards;
      packSession.newFlags = nextFlags;
      if (!nextCards.length) packSession = null;
    }

    playCoinSound();
    checkTrophies();
    showToast(t('bulkSoldToast', { n: soldN, price: fmtPrice(earned), shards: shardGain }), 'gold');
    renderAll();
  }

  function craftSpeciesAction(specId) {
    const spec = DATA.SPECIMEN_BY_ID[specId];
    if (!spec) return;
    const cost = DATA.SHARD_CRAFT_COST[spec.minRarity] || 35;
    if ((state.shards || 0) < cost) {
      playTone(220, 0.14, 'sawtooth', 0.05);
      showToast(t('notEnoughShards', { need: cost, have: state.shards || 0 }));
      return;
    }

    addShards(-cost);
    state.craftedCount = (state.craftedCount || 0) + 1;
    const card = DATA.craftSpecimenCard(specId, state.level);
    state.cards.unshift(card);
    cardByUid.set(card.uid, card);
    metricsDirty = true;
    addExp(DATA.RARITY_EXP[card.rarity] || 2);
    checkTrophies();
    scheduleSave();

    const name = state.lang === 'zh' ? spec.nameZh : spec.nameEn;
    showToast(t('craftedToast', { name, cost }), 'gold');
    triggerRarityFlash(card.rarity);
    playRevealSound(card.rarity);
    openCardModal(card);
    renderAll();
  }

  function claimStipendAction() {
    const now = Date.now();
    if (now < (state.nextStipendAt || 0)) return;
    const amt = computeStipendAmount();
    state.nextStipendAt = now + DATA.STIPEND_COOLDOWN_SEC * 1000;
    addCoins(amt);
    playCoinSound();
    showToast(t('stipendToast', { price: fmtPrice(amt) }), 'green');
    renderAll();
  }

  function buyShopItem(itemKey, openImmediately = false, isFlashDeal = false) {
    if (isRipping) return;
    const cyc = getCycleInfo();
    let cost = DATA.PACK_PRICES[itemKey] || 460;
    let targetPackId = itemKey;
    let qtyToAdd = 1;
    let itemName = '';

    if (isFlashDeal) {
      if (state.flashBoughtCycle === cyc.cycleId) return;
      targetPackId = cyc.flashPackId;
      cost = Math.round((DATA.PACK_PRICES[targetPackId] * 0.8) / 10) * 10;
    }

    if (itemKey === 'basic10') {
      targetPackId = 'basic';
      qtyToAdd = 10;
      cost = DATA.PACK_PRICES.basic10;
      itemName = t('basic10Name');
    } else if (itemKey === 'beacon') {
      cost = DATA.PACK_PRICES.beacon;
      itemName = t('beaconShopName');
    } else {
      const pDef = DATA.PACKS[targetPackId];
      if (!pDef) return;
      itemName = state.lang === 'zh' ? pDef.nameZh : pDef.nameEn;
    }

    if ((state.coins || 0) < cost) {
      playTone(220, 0.14, 'sawtooth', 0.05);
      showToast(t('notEnoughCoins', { need: fmtPrice(cost), have: fmtPrice(state.coins || 0) }));
      return;
    }

    addCoins(-cost);
    state.packsBought = (state.packsBought || 0) + (itemKey === 'basic10' ? 10 : 1);
    if (isFlashDeal) state.flashBoughtCycle = cyc.cycleId;

    if (itemKey === 'beacon') {
      state.beacons = (state.beacons || 0) + 1;
      playCoinSound();
      showToast(t('boughtPackToast', { name: itemName, price: fmtPrice(cost) }), 'green');
      checkTrophies();
      if (openImmediately) switchTab('map');
      else renderAll();
      return;
    }

    state.packs[targetPackId] = (state.packs[targetPackId] || 0) + qtyToAdd;
    state.selectedPack = targetPackId;
    playCoinSound();
    checkTrophies();
    scheduleSave();

    if (openImmediately) {
      startOpenPack(targetPackId, itemKey === 'basic10' ? 10 : 1);
    } else {
      showToast(t('boughtPackToast', { name: itemName, price: fmtPrice(cost) }), 'green');
      renderAll();
    }
  }

  // ---------- Pack Opening (Strict Deduction + Hard Pity + 10-Pull R+) ----------
  function getAvailablePackId() {
    if (state.selectedPack && (state.packs[state.selectedPack] || 0) > 0) {
      return state.selectedPack;
    }
    const keys = Object.keys(state.packs);
    for (let i = 0; i < keys.length; i++) {
      if ((state.packs[keys[i]] || 0) > 0) {
        state.selectedPack = keys[i];
        return keys[i];
      }
    }
    return null;
  }

  function maxFloor(f1, f2) {
    if (!f1) return f2;
    if (!f2) return f1;
    return DATA.RARITY_ORDER.indexOf(f1) >= DATA.RARITY_ORDER.indexOf(f2) ? f1 : f2;
  }

  function startOpenPack(packId, packCountToOpen = 1, soulName = null, isBeaconExpedition = false) {
    if (isRipping) return;

    let pack = DATA.PACKS[packId];
    if (isBeaconExpedition && packId.startsWith('prov_')) {
      if ((state.beacons || 0) <= 0) {
        showToast(t('needBeacon'));
        return;
      }
      state.beacons -= 1;
      state.expeditions = (state.expeditions || 0) + 1;
      pack = { id: packId, count: 2, minFloor: 'R' };
    } else {
      const owned = state.packs[packId] || 0;
      if (!pack || owned <= 0) return;
      if (pack.isSoul && !soulName) {
        openSoulModal(packId);
        return;
      }
      const actualPacks = Math.min(owned, Math.max(1, packCountToOpen));
      packCountToOpen = actualPacks;
      state.packs[packId] = Math.max(0, owned - actualPacks);
      state.packsOpened += actualPacks;
    }

    isRipping = true;
    scheduleSave();
    if (activeTab === 'home') renderPacksTray();
    playRipSound();

    const pack3dApi = typeof window !== 'undefined' ? window.GEO_PACK3D : null;
    const ripped3d = activeTab === 'home' && pack3dApi && pack3dApi.triggerRip();
    const packEl = !ripped3d && activeTab === 'home' ? document.querySelector('.foil-pack') : null;
    if (packEl) packEl.classList.add('ripping');

    const delayMs = prefersReducedMotion() ? 20 : (ripped3d ? 560 : (packEl ? 340 : 60));
    setTimeout(() => {
      const mBefore = getMetrics();
      const seenBefore = new Set(mBefore.species);
      const drawnCards = [];
      const newFlags = [];
      let totalExp = 0;

      const totalCards = pack.count === 1 ? packCountToOpen : Math.min(10, pack.count * packCountToOpen);

      for (let i = 0; i < totalCards; i++) {
        // Compute hard-pity & 10-pull floors cleanly
        let floorOverride = null;
        if ((state.pityUR || 0) + 1 >= DATA.PITY_UR_LIMIT) {
          floorOverride = 'UR';
        } else if ((state.pitySSR || 0) + 1 >= DATA.PITY_SSR_LIMIT) {
          floorOverride = 'SSR';
        }
        if (totalCards >= 10 && i === totalCards - 1 && !drawnCards.some(c => c.rarity !== 'N')) {
          floorOverride = maxFloor(floorOverride, 'R');
        }

        const card = DATA.generateCard(packId, state.level, soulName, floorOverride);

        // Update persistent SSR+ & UR pity counters
        if (card.rarity === 'UR') {
          state.pityUR = 0;
          state.pitySSR = 0;
        } else if (card.rarity === 'SSR') {
          state.pityUR = (state.pityUR || 0) + 1;
          state.pitySSR = 0;
        } else {
          state.pityUR = (state.pityUR || 0) + 1;
          state.pitySSR = (state.pitySSR || 0) + 1;
        }

        const isNew = !seenBefore.has(card.specId);
        seenBefore.add(card.specId);
        drawnCards.push(card);
        newFlags.push(isNew);
        state.cards.unshift(card);
        cardByUid.set(card.uid, card);
        totalExp += DATA.RARITY_EXP[card.rarity] || 1;
      }

      metricsDirty = true;
      addExp(totalExp);
      checkTrophies();
      scheduleSave();

      let bestRarity = 'N';
      for (let i = 0; i < drawnCards.length; i++) {
        if (DATA.RARITY_ORDER.indexOf(drawnCards[i].rarity) > DATA.RARITY_ORDER.indexOf(bestRarity)) {
          bestRarity = drawnCards[i].rarity;
        }
      }

      packSession = {
        packId,
        cards: drawnCards,
        newFlags,
        totalExp,
        isExpedition: isBeaconExpedition,
        mode: drawnCards.length === 1 ? 'single' : 'multi'
      };
      isRipping = false;

      if (activeTab !== 'home') switchTab('home');
      triggerRarityFlash(bestRarity);
      playRevealSound(bestRarity);
      renderAll();
    }, delayMs);
  }

  function triggerRarityFlash(rarity) {
    if (prefersReducedMotion()) return;
    if (!['SR', 'SSR', 'UR'].includes(rarity)) return;
    const overlay = document.getElementById('revealOverlay');
    const text = document.getElementById('revealBannerText');
    overlay.className = 'reveal-overlay';
    void overlay.offsetWidth;
    text.textContent = rarity === 'UR' ? '✦ UR ✦' : rarity;
    overlay.classList.add('show', rarity);
    setTimeout(() => overlay.classList.remove('show', rarity), rarity === 'UR' ? 1200 : rarity === 'SSR' ? 920 : 680);
  }

  // ---------- Five-Discipline Collector Card HTML (Per-DOM data-lens, Real Optical Constants, Study Mode) ----------
  function buildSpecimenCardHTML(card, isNew, isMicroView = false, isStudyPreview = false) {
    const spec = DATA.getSpecimenById(card.specId);
    const prov = PROVS.BY_ID[spec.prov] || PROVS.LIST[0];
    const lang = state.lang;
    const safeRarity = DATA.RARITY_ORDER.includes(card.rarity) ? card.rarity : 'N';
    const safeUid = esc(card.uid);

    const name = lang === 'zh' ? spec.nameZh : spec.nameEn;
    const model = lang === 'zh' ? spec.modelZh : spec.modelEn;
    const provName = lang === 'zh' ? prov.nameZh : prov.nameEn;
    const tect = lang === 'zh' ? prov.tectZh : prov.tectEn;
    const petro = lang === 'zh' ? prov.petroZh : prov.petroEn;
    const microNote = lang === 'zh' ? spec.microNoteZh : spec.microNoteEn;
    const dep = lang === 'zh' ? prov.depZh : prov.depEn;
    const quote = lang === 'zh' ? spec.quoteZh : spec.quoteEn;

    const catLabel = {
      rock: t('catRock'), mineral: t('catMineral'),
      ore: t('catOre'), tectonic: t('catTectonic')
    }[spec.cat] || spec.cat;

    const timelinePct = Math.max(2, Math.min(98, ((4600 - card.ageMa) / 4600) * 100));
    const ageStr = DATA.formatAge(card.ageMa, lang);
    const isHdArt = ART.hasHdArt(spec, isMicroView);
    const artUrl = ART.renderCardArt(spec, safeRarity, card.seed, isMicroView);
    const opticsHtml = OPTICS ? OPTICS.buildOpticsPanelHTML(spec, lang) : '';
    const radarHtml = ART.buildRadarSVG(card.stats, safeRarity, lang);
    const shardGain = DATA.SHARD_YIELD[safeRarity] || 1;

    const talentsHtml = (card.talents && card.talents.length)
      ? card.talents.map(tl => {
          const def = DATA.TALENTS[tl.id];
          if (!def) return '';
          const safeTier = DATA.RARITY_ORDER.includes(tl.tier) ? tl.tier : 'R';
          return `<button class="talent-chip" data-action="rank-talent" data-talent="${esc(tl.id)}" data-tier="${safeTier}">
            <span class="talent-tier ${safeTier}">${safeTier}</span>
            <span>${esc(lang === 'zh' ? def.zh : def.en)}</span>
          </button>`;
        }).join('')
      : `<span style="font-size:10.5px;color:var(--ink-muted)">${t('noTalents')}</span>`;

    return `
      <article class="specimen-card rarity-${safeRarity}${isHdArt ? ' has-hd-art' : ''}" data-card-uid="${safeUid}" data-spec-id="${esc(spec.id)}" data-lens="${isMicroView ? 'micro' : 'hand'}">
        <div class="holo-foil-grain" aria-hidden="true"></div>
        <div class="holo-sheen" aria-hidden="true"></div>
        <div class="card-corner-ornaments" aria-hidden="true"></div>

        <div class="card-col-left">
          <div class="card-head">
            <span class="card-no">${isStudyPreview ? `ATLAS · ${esc(spec.prov)}` : `NO. ${DATA.formatSpecimenNo(card.specNo)}`}</span>
            <div class="card-badges">
              ${isNew ? `<span class="new-pill">${t('newBadge')}</span>` : ''}
              <span class="rarity-pill ${safeRarity}">${safeRarity}</span>
              ${!isStudyPreview ? `<span class="pts-badge">${card.pts} ${t('pts')}</span>` : ''}
              ${!isStudyPreview ? `<span class="price-tag ${card.isGiftCode ? 'replica' : safeRarity}" title="${t('priceLabel')}">${card.isGiftCode ? t('replicaTag') : fmtPrice(card.price)}</span>` : ''}
            </div>
          </div>

          ${isStudyPreview ? `<div class="study-preview-banner">${esc(t('studyPreviewBadge'))}</div>` : ''}
          ${card.soulName ? `<div class="soul-banner">🧭 ${esc(t('soulPrefix', { name: card.soulName }))}</div>` : ''}

          <div class="card-art-frame" data-hd="${isHdArt ? '1' : '0'}" data-action="zoom-art" data-uid="${safeUid}" data-spec="${esc(spec.id)}" title="${esc(t('clickToZoom'))}">
            <img class="card-art-img${isHdArt ? ' hd-art' : ''}" decoding="async" src="${artUrl}" alt="${esc(name)}" />
            <div class="art-holo-glint" aria-hidden="true"></div>
            <div class="card-art-top-left">
              <span class="card-cat-tag">${esc(catLabel)}</span>
              ${isHdArt ? `<span class="hd-art-badge" title="Nano Banana 2.1 Illustrated">✦ HD</span>` : ''}
            </div>
            <div class="card-art-top-right">
              <button class="card-zoom-btn" data-action="zoom-art" data-uid="${safeUid}" data-spec="${esc(spec.id)}" title="${esc(t('zoomArt'))}" aria-label="${esc(t('zoomArt'))}">🔍</button>
              ${!isStudyPreview ? `<button class="card-fav-btn ${card.fav ? 'faved' : ''}" data-action="toggle-fav" data-uid="${safeUid}" aria-label="Favorite">${card.fav ? '♥' : '♡'}</button>` : ''}
            </div>
            ${isMicroView ? `<span class="lens-scale-tag">${t('microLensBadge')}</span>` : ''}
            <button class="lens-toggle-btn" data-action="toggle-lens" data-uid="${safeUid}" data-spec="${esc(spec.id)}">
              ${isMicroView ? t('viewHand') : t('viewMicro')}
            </button>
          </div>

          ${isMicroView ? `
            <div class="stage-rotator-bar card-stage-rotator">
              <span class="stage-lbl">${esc(t('stageAngleLabel'))}</span>
              <input type="range" class="stage-slider" data-stage-spec="${esc(spec.id)}" min="0" max="360" value="45" />
              <span class="stage-deg">45°</span>
            </div>
          ` : ''}

          <div class="card-title-line">
            <h3 class="card-name">${esc(name)}</h3>
            <span class="model-tag">${esc(model)}</span>
          </div>

          <button class="prov-jump-btn" data-action="jump-prov" data-prov="${esc(spec.prov)}">
            📍 [${esc(spec.prov)}] ${esc(provName)} →
          </button>

          <div class="card-formula" title="${esc(spec.formula)}">🧪 ${esc(spec.formula)}</div>

          <div class="whisper-box">
            <div class="whisper-text">“${esc(quote)}”</div>
          </div>
        </div>

        <div class="card-col-right">
          ${opticsHtml}

          <div class="dossier-grid">
            <div class="dossier-cell">
              <span class="dossier-lbl">⛰️ ${t('dossierTect')}:</span>
              <span class="dossier-val">${esc(tect)}</span>
            </div>
            <div class="dossier-cell">
              <span class="dossier-lbl">🪨 ${t('dossierPetro')}:</span>
              <span class="dossier-val">${esc(petro)}</span>
            </div>
            <div class="dossier-cell micro-highlight">
              <span class="dossier-lbl">🔬 ${t('dossierMicro')}:</span>
              <span class="dossier-val">${esc(microNote)}</span>
            </div>
            <div class="dossier-cell" style="grid-column:1/-1;">
              <span class="dossier-lbl">⛏️ ${t('dossierDep')}:</span>
              <span class="dossier-val">${esc(dep)}</span>
            </div>
          </div>

          <div class="timeline-box" role="button" tabindex="0" data-action="rank-age" data-uid="${safeUid}">
            <div class="timeline-row">
              <span>${t('formedAt')}: ${esc(ageStr)}</span>
              <span>${t('earthAgeBar')}</span>
            </div>
            <div class="timeline-track">
              <div class="timeline-marker" style="left:${timelinePct.toFixed(1)}%"></div>
            </div>
          </div>

          <div class="radar-and-traits">
            <div class="radar-wrap" data-card-uid="${safeUid}">${radarHtml}</div>
            <div class="talents-section">
              <div class="talents-head">
                <span>${t('talentsTitle')}</span>
                ${!isStudyPreview ? `
                  <div style="display:flex;align-items:center;gap:6px;">
                    <button class="card-sell-btn" data-action="sell-card" data-uid="${safeUid}" ${(card.fav || card.isGiftCode) ? 'disabled' : ''}>
                      ${card.isGiftCode ? t('sellReplicaLocked') : card.fav ? t('sellFavLocked') : t('sellCardBtn', { price: fmtPrice(card.price), shards: shardGain })}
                    </button>
                    <button class="footer-link" data-action="share-card" data-uid="${safeUid}">📋 ${t('copyShare')}</button>
                  </div>
                ` : ''}
              </div>
              <div class="talents-list">${talentsHtml}</div>
            </div>
          </div>

          <div class="card-tip">${t('clickForRank')}</div>
        </div>
      </article>
    `;
  }

  // ---------- rAF-Throttled 3D Card Tilt (pokemon-cards-css Optical Shader Pipeline) ----------
  let tiltRaf = 0;
  let pendingTiltEl = null;
  let pendingClientX = 0, pendingClientY = 0;

  function setupCardTilt(rootEl) {
    rootEl.addEventListener('pointermove', (e) => {
      if (prefersReducedMotion() || e.pointerType === 'touch') return;
      const cardEl = e.target.closest('.specimen-card');
      if (!cardEl) return;
      pendingTiltEl = cardEl;
      pendingClientX = e.clientX;
      pendingClientY = e.clientY;
      if (!tiltRaf) {
        tiltRaf = requestAnimationFrame(() => {
          tiltRaf = 0;
          if (!pendingTiltEl || !pendingTiltEl.isConnected) return;
          const rect = pendingTiltEl.getBoundingClientRect();
          const px = Math.max(0, Math.min(1, (pendingClientX - rect.left) / rect.width));
          const py = Math.max(0, Math.min(1, (pendingClientY - rect.top) / rect.height));
          const dx = px - 0.5;
          const dy = py - 0.5;
          const fromCenter = Math.min(1, Math.hypot(dx, dy) * 1.45);
          const rx = -dy * 9;
          const ry = dx * 9;
          const angle = 110 + dx * 64 + dy * 28;
          const bgX = 37 + px * 26;
          const bgY = 33 + py * 34;
          pendingTiltEl.classList.add('is-tilting');
          pendingTiltEl.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(5px)`;
          pendingTiltEl.style.setProperty('--pointer-x', (px * 100).toFixed(1) + '%');
          pendingTiltEl.style.setProperty('--pointer-y', (py * 100).toFixed(1) + '%');
          pendingTiltEl.style.setProperty('--pointer-from-center', fromCenter.toFixed(3));
          pendingTiltEl.style.setProperty('--background-x', bgX.toFixed(1) + '%');
          pendingTiltEl.style.setProperty('--background-y', bgY.toFixed(1) + '%');
          pendingTiltEl.style.setProperty('--holo-angle', angle.toFixed(1) + 'deg');
          pendingTiltEl.style.setProperty('--card-opacity', '1');
        });
      }
    }, { passive: true });

    rootEl.addEventListener('pointerout', (e) => {
      const cardEl = e.target.closest('.specimen-card');
      if (cardEl && !cardEl.contains(e.relatedTarget)) {
        cardEl.classList.remove('is-tilting');
        cardEl.style.transform = '';
        cardEl.style.setProperty('--pointer-x', '50%');
        cardEl.style.setProperty('--pointer-y', '32%');
        cardEl.style.setProperty('--pointer-from-center', '0.35');
        cardEl.style.setProperty('--background-x', '50%');
        cardEl.style.setProperty('--background-y', '50%');
        cardEl.style.setProperty('--holo-angle', '118deg');
        cardEl.style.setProperty('--card-opacity', '0');
      }
    }, { passive: true });
  }

  // ---------- Delegated Card Actions (Independent Per-DOM Lens State!) ----------
  function handleDelegatedCardAction(e, isInsideModal) {
    const statNode = e.target.closest('.radar-label-btn');
    if (statNode) {
      const wrap = statNode.closest('[data-card-uid]');
      const card = wrap ? cardByUid.get(wrap.getAttribute('data-card-uid')) : null;
      if (!card) return true;
      const statKey = statNode.getAttribute('data-stat');
      const val = card.stats[statKey] || 0;
      const cap = statKey.charAt(0).toUpperCase() + statKey.slice(1);
      const tier = DATA.statTier(val);
      openRankModal(`${t('stat' + cap)} · ${val}${tier ? ' (' + tier + ')' : ''}`, DATA.computeGlobalRank(val, 160), t('stat' + cap + 'Desc'));
      return true;
    }

    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return false;
    const act = actionEl.getAttribute('data-action');

    if (act === 'zoom-art') {
      e.stopPropagation();
      const card = cardByUid.get(actionEl.getAttribute('data-uid'));
      const cardEl = actionEl.closest('.specimen-card');
      const specId = actionEl.getAttribute('data-spec') || (cardEl && cardEl.getAttribute('data-spec-id')) || (card && card.specId);
      const spec = specId ? DATA.getSpecimenById(specId) : null;
      if (!spec) return true;
      const isMicro = cardEl ? cardEl.getAttribute('data-lens') === 'micro' : false;
      openLightbox({
        spec,
        rarity: card ? card.rarity : spec.minRarity,
        seed: card ? card.seed : 0,
        ageMa: card ? card.ageMa : spec.ageMa[0],
        isMicro,
        hideIdentity: false
      });
      return true;
    }

    if (act === 'toggle-fav') {
      e.stopPropagation();
      const card = cardByUid.get(actionEl.getAttribute('data-uid'));
      if (!card) return true;
      card.fav = !card.fav;
      markCardsChanged();
      actionEl.classList.toggle('faved', card.fav);
      actionEl.textContent = card.fav ? '♥' : '♡';
      const cardRoot = actionEl.closest('.specimen-card');
      if (cardRoot && !card.isGiftCode) {
        const sellBtn = cardRoot.querySelector('.card-sell-btn');
        if (sellBtn) {
          const shardGain = DATA.SHARD_YIELD[card.rarity] || 1;
          sellBtn.disabled = card.fav;
          sellBtn.textContent = card.fav ? t('sellFavLocked') : t('sellCardBtn', { price: fmtPrice(card.price), shards: shardGain });
        }
      }
      playTone(card.fav ? 660 : 440, 0.08, 'sine', 0.05);
      if (activeTab === 'collection') renderCollection();
      if (activeTab === 'home' && packSession && packSession.mode === 'multi') renderHome();
      return true;
    }

    if (act === 'sell-card') {
      e.stopPropagation();
      sellCardByUid(actionEl.getAttribute('data-uid'), isInsideModal);
      return true;
    }

    if (act === 'toggle-lens') {
      e.stopPropagation();
      const card = cardByUid.get(actionEl.getAttribute('data-uid'));
      const cardEl = actionEl.closest('.specimen-card');
      const specId = actionEl.getAttribute('data-spec') || (cardEl && cardEl.getAttribute('data-spec-id')) || (card && card.specId);
      if (!specId || !cardEl) return true;
      const nextMicro = cardEl.getAttribute('data-lens') !== 'micro';
      cardEl.setAttribute('data-lens', nextMicro ? 'micro' : 'hand');
      if (nextMicro) {
        state.microViews = (state.microViews || 0) + 1;
        checkTrophies();
      }
      playTone(nextMicro ? 784 : 523.25, 0.08, 'triangle', 0.06);
      const spec = DATA.getSpecimenById(specId);
      const nextHd = ART.hasHdArt(spec, nextMicro);
      const img = cardEl.querySelector('.card-art-img');
      if (img) {
        img.src = ART.renderCardArt(spec, card ? card.rarity : spec.minRarity, card ? card.seed : 0, nextMicro);
        img.classList.toggle('hd-art', nextHd);
        img.style.filter = '';
      }
      cardEl.classList.toggle('has-hd-art', nextHd);
      actionEl.textContent = nextMicro ? t('viewHand') : t('viewMicro');
      const frame = cardEl.querySelector('.card-art-frame');
      frame.setAttribute('data-hd', nextHd ? '1' : '0');
      const topLeft = frame.querySelector('.card-art-top-left') || frame;
      const existingHdBadge = topLeft.querySelector('.hd-art-badge');
      if (nextHd && !existingHdBadge) {
        const badge = document.createElement('span');
        badge.className = 'hd-art-badge';
        badge.title = 'Nano Banana 2.1 Illustrated';
        badge.textContent = '✦ HD';
        topLeft.appendChild(badge);
      } else if (!nextHd && existingHdBadge) {
        existingHdBadge.remove();
      }
      const existingScale = frame.querySelector('.lens-scale-tag');
      if (nextMicro && !existingScale) {
        const span = document.createElement('span');
        span.className = 'lens-scale-tag';
        span.textContent = t('microLensBadge');
        frame.appendChild(span);
      } else if (!nextMicro && existingScale) {
        existingScale.remove();
      }
      // Dynamically mount / unmount interactive 0°-360° Polarizing Stage Rotator!
      const colLeft = cardEl.querySelector('.card-col-left');
      const existingRot = colLeft ? colLeft.querySelector('.card-stage-rotator') : null;
      if (nextMicro && colLeft && !existingRot) {
        const rot = document.createElement('div');
        rot.className = 'stage-rotator-bar card-stage-rotator';
        rot.innerHTML = `<span class="stage-lbl">${esc(t('stageAngleLabel'))}</span><input type="range" class="stage-slider" data-stage-spec="${esc(spec.id)}" min="0" max="360" value="45" /><span class="stage-deg">45°</span>`;
        frame.insertAdjacentElement('afterend', rot);
      } else if (!nextMicro && existingRot) {
        existingRot.remove();
      }
      return true;
    }

    if (act === 'jump-prov') {
      const pid = actionEl.getAttribute('data-prov');
      if (isInsideModal) closeModal();
      selectedProvId = pid;
      mapRegime = 'all';
      switchTab('map');
      return true;
    }

    if (act === 'share-card') {
      const card = cardByUid.get(actionEl.getAttribute('data-uid'));
      if (!card) return true;
      const spec = DATA.getSpecimenById(card.specId);
      const code = DATA.encodeCardCode(card);
      const name = state.lang === 'zh' ? spec.nameZh : spec.nameEn;
      const text = `[${t('title')}] ${card.rarity} ${name} (${card.pts} ${t('pts')} · ${fmtPrice(card.price)}) · [${spec.prov}] · NO.${DATA.formatSpecimenNo(card.specNo)}\nCode: ${code}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
      showToast(t('shareCopied'), 'green');
      return true;
    }

    if (act === 'rank-age') {
      const card = cardByUid.get(actionEl.getAttribute('data-uid'));
      if (!card) return true;
      const ageNorm = Math.min(155, Math.round((card.ageMa / 4600) * 155));
      openRankModal(`${t('formedAt')}: ${DATA.formatAge(card.ageMa, state.lang)}`, DATA.computeGlobalRank(ageNorm, 160), t('statAgeDesc'));
      return true;
    }

    if (act === 'rank-talent') {
      const tid = actionEl.getAttribute('data-talent');
      const tier = actionEl.getAttribute('data-tier');
      const def = DATA.TALENTS[tid];
      if (!def) return true;
      const scoreMap = { R: 108, SR: 124, SSR: 138, UR: 152 };
      openRankModal(`${tier} · ${state.lang === 'zh' ? def.zh : def.en}`, DATA.computeGlobalRank(scoreMap[tier] || 105, 160), state.lang === 'zh' ? def.descZh : def.descEn);
      return true;
    }

    return false;
  }

  // ---------- Render: Header & Status (Dynamic Province & Species Counts) ----------
  function renderHeaderAndStatus() {
    const m = getMetrics();
    const totalProvs = PROVS.LIST.length;
    const totalSpecs = DATA.SPECIMENS.length;

    document.getElementById('brandTitle').textContent = t('title');
    document.getElementById('brandSub').textContent = t('subtitle');
    document.getElementById('tabHome').textContent = t('navHome');
    document.getElementById('tabMap').textContent = `${t('navMap')} (${m.provCount}/${totalProvs})`;
    document.getElementById('tabCollection').textContent = `${t('navCollection')} (${m.uniqueCount}/${totalSpecs})`;
    document.getElementById('tabTrophies').textContent = `${t('navTrophies')} (${state.trophies.length}/${DATA.TROPHIES.length})`;

    document.getElementById('soundToggleBtn').textContent = state.sound ? '🔊' : '🔇';
    document.getElementById('langToggleBtn').textContent = state.lang === 'zh' ? 'English' : '中文';
    const themeBtn = document.getElementById('themeToggleBtn');
    if (themeBtn) {
      themeBtn.textContent = state.theme === 'light' ? '🌙' : '☀️';
      themeBtn.title = state.theme === 'light' ? t('themeDark') : t('themeLight');
    }
    const mobLabels = {
      mobTabHome: t('navHome'),
      mobTabMap: state.lang === 'zh' ? '地质图' : 'Map',
      mobTabCollection: state.lang === 'zh' ? '图鉴' : 'Atlas',
      mobTabTrophies: t('navTrophies'),
      mobTabMarket: (state.lang === 'zh' ? '补给' : 'Supply') + (hasAnyFreeReady() ? '●' : '')
    };
    for (const id in mobLabels) {
      const el = document.getElementById(id);
      const lbl = el && el.querySelector ? el.querySelector('.mob-nav-label') : null;
      if (lbl) lbl.textContent = mobLabels[id];
    }

    document.getElementById('lvBadge').textContent = `${t('lv')} ${state.level}`;
    const expCap = DATA.getExpCap(state.level);
    document.getElementById('expNum').textContent = `${state.exp} / ${expCap}`;
    const filledPips = Math.min(10, Math.round((state.exp / expCap) * 10));
    let pips = '';
    for (let i = 0; i < 10; i++) pips += `<div class="exp-pip ${i < filledPips ? 'filled' : ''}"></div>`;
    document.getElementById('expPips').innerHTML = pips;

    document.getElementById('walletText').textContent = t('walletLabel');
    document.getElementById('walletAmount').textContent = fmtPrice(state.coins || 0);
    document.getElementById('shardText').textContent = t('shardsLabel');
    document.getElementById('shardAmount').textContent = state.shards || 0;
    document.getElementById('quizBtnText').textContent = t('quizBtn');
    document.getElementById('beaconText').textContent = t('beacons');
    document.getElementById('beaconCount').textContent = state.beacons || 0;
    document.getElementById('dropRatesText').textContent = t('dropRates');
    document.getElementById('chestText').textContent = t('chests');
    document.getElementById('chestCount').textContent = state.chests;
    document.getElementById('chestBtn').classList.toggle('has-chests', state.chests > 0);
    const mktDot = hasAnyFreeReady() ? ' ●' : '';
    document.getElementById('tabMarket').textContent = t('navMarket') + mktDot;

    document.getElementById('footerOpened').textContent = t('openedPacks', {
      n: state.packsOpened,
      p: m.provCount,
      tp: totalProvs,
      val: fmtPrice(m.totalValue)
    });
    document.getElementById('giftBtn').textContent = `🎁 ${t('giftBtn')}`;
    document.getElementById('aboutBtn').textContent = `💾 ${t('aboutBtn')}`;
    document.getElementById('myPacksLabel').textContent = t('myPacks');
    document.getElementById('quickMapBtn').textContent = `🗺️ ${t('navMap')}`;
    document.getElementById('quickMarketBtn').textContent = `→ ${t('goMarket')}`;
  }

  // ---------- Render: Home ----------
  function renderHome() {
    const arena = document.getElementById('packArena');
    const pack3dApi = typeof window !== 'undefined' ? window.GEO_PACK3D : null;

    if (packSession && packSession.mode === 'single') {
      if (pack3dApi) pack3dApi.unmount();
      const curCard = packSession.cards[0];
      const isNew = packSession.newFlags[0];
      const curPackId = packSession.packId;
      const packDef = DATA.PACKS[curPackId];
      const ownedSame = packDef ? (state.packs[curPackId] || 0) : 0;
      const canTenSame = packDef && !packDef.isSoul && packDef.count === 1 && ownedSame >= 10;
      const hasAny = getAvailablePackId() !== null;

      arena.innerHTML = `
        <div class="card-stage">
          ${buildSpecimenCardHTML(curCard, isNew, false)}
          <div class="card-controls">
            ${ownedSame > 0
              ? `<button class="primary-btn" data-home-act="open-one" data-pack="${esc(curPackId)}">${t('openOne')} (${ownedSame})</button>`
              : (hasAny ? `<button class="primary-btn" data-home-act="done">${t('nextPack')} →</button>` : '')}
            ${canTenSame ? `<button class="ten-pull-btn" style="padding:7px 15px;font-size:12.5px;" data-home-act="open-ten" data-pack="${esc(curPackId)}">${t('openTen')} (-10)</button>` : ''}
            <button class="secondary-btn" data-home-act="done">${t('donePack')}</button>
          </div>
        </div>
      `;
    } else if (packSession && packSession.mode === 'multi') {
      if (pack3dApi) pack3dApi.unmount();
      const cards = packSession.cards;
      const counts = { UR: 0, SSR: 0, SR: 0, R: 0, N: 0 };
      let pullTotalVal = 0;
      for (let i = 0; i < cards.length; i++) {
        counts[cards[i].rarity]++;
        pullTotalVal += (cards[i].price || 0);
      }

      const rarityChips = ['UR', 'SSR', 'SR', 'R', 'N']
        .filter(r => counts[r] > 0)
        .map(r => `<span class="rarity-pill ${r}">${r} ×${counts[r]}</span>`)
        .join(' ');

      const curPackId = packSession.packId;
      const packDef = DATA.PACKS[curPackId];
      const ownedSame = packDef ? (state.packs[curPackId] || 0) : 0;
      const tenNeed = packDef && packDef.count === 1 ? 10 : 1;
      const canAgain = packDef && ownedSame >= tenNeed;
      const gridClass = cards.length === 3 ? 'ten-pull-grid count-3' : cards.length === 2 ? 'ten-pull-grid count-2' : 'ten-pull-grid';
      const m = getMetrics();

      arena.innerHTML = `
        <div class="multi-stage">
          <div class="multi-summary-bar">
            <span>${t('multiSummary', { n: cards.length, exp: packSession.totalExp, val: fmtPrice(pullTotalVal) })}</span>
            ${rarityChips}
          </div>

          <div class="${gridClass}">
            ${cards.map((c, idx) => {
              const spec = DATA.getSpecimenById(c.specId);
              const name = state.lang === 'zh' ? spec.nameZh : spec.nameEn;
              const isNew = packSession.newFlags[idx];
              const safeR = DATA.RARITY_ORDER.includes(c.rarity) ? c.rarity : 'N';
              return `
                <div class="pull-tile rarity-${safeR}" role="button" tabindex="0" data-home-act="inspect-tile" data-idx="${idx}" style="animation-delay:${idx * 35}ms">
                  <div class="pull-tile-art-wrap">
                    <img class="pull-tile-art${ART.hasHdArt(spec, false) ? ' hd-art' : ''}" decoding="async" src="${ART.renderCardArt(spec, safeR, c.seed, false, 'thumb')}" alt="${esc(name)}" />
                    <div class="pull-tile-badges">
                      <span class="rarity-pill ${safeR}">${safeR}</span>
                      ${isNew ? `<span class="new-pill">${t('newBadge')}</span>` : ''}
                    </div>
                    <button class="pull-tile-fav ${c.fav ? 'faved' : ''}" data-action="toggle-fav" data-uid="${esc(c.uid)}" aria-label="Favorite">${c.fav ? '♥' : '♡'}</button>
                    <span class="tile-price-tag">${fmtPrice(c.price)}</span>
                  </div>
                  <div class="pull-tile-name">[${esc(spec.prov)}] ${esc(name)}</div>
                  <div class="pull-tile-sub">
                    <span>${c.pts} ${t('pts')}</span>
                    <span>${DATA.formatAge(c.ageMa, state.lang)}</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="card-controls">
            ${packSession.isExpedition
              ? `<button class="primary-btn" data-home-act="back-map">🗺️ ${t('goMap')}</button>`
              : (canAgain
                  ? `<button class="ten-pull-btn" style="padding:7px 18px;font-size:13px;" data-home-act="again" data-pack="${esc(curPackId)}">${packDef.count === 1 ? `${t('openTenAgain')} (${ownedSame})` : `${t('nextPack')} (${ownedSame}) →`}</button>`
                  : (packDef && packDef.count === 1 && ownedSame >= 2
                      ? `<button class="ten-pull-btn" style="padding:7px 16px;font-size:12.5px;" data-home-act="open-rem" data-pack="${esc(curPackId)}">${t('openRemaining', { n: ownedSame })}</button>`
                      : `<button class="primary-btn" data-home-act="go-market">🛒 ${t('goMarket')} →</button>`
                    )
                )
            }
            ${m.duplicateCount > 0 ? `<button class="recycle-btn" data-home-act="recycle-dupes">${t('bulkSellBtn', { n: m.duplicateCount, price: fmtPrice(m.duplicateValue), shards: m.duplicateShards })}</button>` : ''}
            <button class="secondary-btn" data-home-act="done">${t('donePack')}</button>
          </div>
        </div>
      `;
    } else {
      const availId = getAvailablePackId();
      if (!availId) {
        if (pack3dApi) pack3dApi.unmount();
        arena.innerHTML = `
          <div class="empty-state">
            <div style="font-size:38px">🪨</div>
            <div>${t('noPacks')}</div>
            <div class="card-controls">
              <button class="ten-pull-btn" data-home-act="buy-ten-rip">${t('buyTenQuick', { price: fmtPrice(DATA.PACK_PRICES.basic10) })}</button>
              <button class="primary-btn" data-home-act="buy-one-rip">${t('buyOneQuick', { price: fmtPrice(DATA.PACK_PRICES.basic) })}</button>
              <button class="secondary-btn" data-home-act="go-market">${t('goMarket')} →</button>
              <button class="secondary-btn" data-home-act="back-map">🗺️ ${t('goMap')}</button>
            </div>
          </div>
        `;
      } else {
        const pack = DATA.PACKS[availId];
        const qty = state.packs[availId] || 0;
        const pName = state.lang === 'zh' ? pack.nameZh : pack.nameEn;
        const pDesc = state.lang === 'zh' ? pack.descZh : pack.descEn;
        const pTag = state.lang === 'zh' ? pack.tagZh : pack.tagEn;

        const isSingleCardPack = pack.count === 1 && !pack.isSoul;
        const multiSpecCount = Math.min(qty, 3);
        const showMultiSpec = !pack.isSoul && pack.count > 1 && qty >= 2;
        const unitSuf = t('packUnitSuffix');

        const packArtUrl = ART.getPackArtUrl ? ART.getPackArtUrl(availId) : null;
        const ssrPct = Math.min(100, Math.round(((state.pitySSR || 0) / DATA.PITY_SSR_LIMIT) * 100));
        const urPct = Math.min(100, Math.round(((state.pityUR || 0) / DATA.PITY_UR_LIMIT) * 100));
        const use3dPack = Boolean(pack3dApi && pack3dApi.isAvailable());

        const fallback2dHtml = `
          <div class="foil-pack" id="activeFoilPack" role="button" tabindex="0" data-pack="${esc(availId)}" style="--pack-accent:${pack.accent};background:linear-gradient(155deg, ${pack.color1}, ${pack.color2});">
            <div class="foil-top-cap">
              <div class="foil-crimp-top"></div>
              <div class="foil-seal" id="foilSeal">
                <div class="foil-tear-progress" id="tearProgress"></div>
                <span class="foil-seal-left">
                  <span class="foil-seal-tab">✂</span>
                  <span class="foil-seal-text">${esc(t('tearSealText'))}</span>
                </span>
                <span class="foil-seal-serial">4.6B · S01</span>
              </div>
            </div>
            <div class="foil-light-crack" aria-hidden="true"></div>
            <div class="foil-pouch-main">
              ${packArtUrl ? `<img class="foil-pack-bg" decoding="async" src="${packArtUrl}" alt="${esc(pName)}" />` : ''}
              <div class="foil-pack-holo" aria-hidden="true"></div>
              <div class="foil-body">
                <div class="foil-body-top">
                  <span class="pack-series-mark">GEO ARCHIVE</span>
                  <span class="pack-tag">${esc(pTag)}</span>
                </div>
                <div class="foil-body-bottom">
                  <div class="pack-title">${esc(pName)}</div>
                  <div class="pack-desc">${esc(pDesc)}</div>
                  <div class="pack-foot">
                    <span>${esc(t('cardsPerPack', { n: pack.count }))}</span>
                    <span class="pack-qty-badge">×${qty}</span>
                  </div>
                </div>
              </div>
            </div>
            <div class="foil-crimp-bottom"></div>
          </div>
          <div class="drag-hint">👆 ${t('dragSeal')}</div>
        `;

        arena.innerHTML = `
          <div class="pack-ready-layout">
            <div class="foil-pack-wrap" id="foilPackWrap">
              ${use3dPack ? `
                <div class="pack3d-stage" id="pack3dStage" style="--pack-accent:${pack.accent};">
                  <span class="pack3d-badge">3D FOIL · 360°</span>
                </div>
                <div class="pack3d-controls">
                  <button class="pack3d-mini-btn" id="flipPack3dBtn" type="button">${esc(t('flipPackBack'))}</button>
                  <button class="pack3d-mini-btn" data-home-act="open-one" data-pack="${esc(availId)}" type="button">✂ ${esc(t('openOne'))}</button>
                </div>
                <div class="drag-hint">👆 ${esc(t('drag3dHint'))}</div>
              ` : fallback2dHtml}
            </div>

            <div class="pack-console">
              <div>
                <div class="console-kicker">✦ ${esc(pTag)} · ${esc(t('ownedStock', { n: qty }))}</div>
                <div class="console-title">${esc(pName)}</div>
                <div class="console-desc" style="margin-top:5px">${esc(pDesc)}</div>
              </div>
              ${isSingleCardPack && qty >= 10 ? `<div class="console-pity">✨ ${t('tenGuarantee')}</div>` : ''}
              <div class="pity-meter-box">
                <div class="pity-meter-row">
                  <div class="pity-meter-head"><span>SSR+ 保底 / Pity</span><strong>${state.pitySSR || 0} / ${DATA.PITY_SSR_LIMIT}</strong></div>
                  <div class="pity-bar-track"><div class="pity-bar-fill ssr" style="width:${ssrPct}%"></div></div>
                </div>
                <div class="pity-meter-row">
                  <div class="pity-meter-head"><span>UR 保底 / Pity</span><strong>${state.pityUR || 0} / ${DATA.PITY_UR_LIMIT}</strong></div>
                  <div class="pity-bar-track"><div class="pity-bar-fill ur" style="width:${urPct}%"></div></div>
                </div>
              </div>
              <div class="console-btns">
                ${isSingleCardPack
                  ? (qty >= 10
                      ? `<button class="ten-pull-btn" data-home-act="open-ten" data-pack="${esc(availId)}">${t('openTen')} (-10${unitSuf})</button>`
                      : (qty >= 2
                          ? `<button class="ten-pull-btn" data-home-act="open-rem" data-pack="${esc(availId)}">${t('openRemaining', { n: qty })} (-${qty}${unitSuf})</button>
                             <button class="secondary-btn" data-home-act="buy-ten-rip">${t('buyTenQuick', { price: fmtPrice(DATA.PACK_PRICES.basic10) })}</button>`
                          : `<button class="secondary-btn" data-home-act="buy-ten-rip">${t('buyTenQuick', { price: fmtPrice(DATA.PACK_PRICES.basic10) })}</button>`
                        )
                    )
                  : ''
                }
                ${showMultiSpec
                  ? `<button class="ten-pull-btn" data-home-act="open-multi-spec" data-pack="${esc(availId)}" data-count="${multiSpecCount}">${t('openMulti', { n: multiSpecCount })} (-${multiSpecCount}${unitSuf})</button>`
                  : ''
                }
                <button class="primary-btn" data-home-act="open-one" data-pack="${esc(availId)}">✂ ${t('openOne')} (-1${unitSuf})</button>
              </div>
            </div>
          </div>
        `;

        if (use3dPack) {
          const stageEl = document.getElementById('pack3dStage');
          const mounted = pack3dApi.mount(stageEl, {
            id: availId,
            name: pName,
            desc: pDesc,
            tag: pTag,
            cardsText: t('cardsPerPack', { n: pack.count }),
            tearText: t('tearSealText'),
            qty,
            accent: pack.accent,
            color1: pack.color1,
            color2: pack.color2,
            artUrl: packArtUrl
          }, {
            onOpenRequest: () => {
              if (!isRipping) startOpenPack(availId, 1);
            },
            onTearTick: (p) => {
              playTone(360 + p * 480, 0.03, 'triangle', 0.03);
            }
          });
          if (mounted) {
            const badge = document.createElement('span');
            badge.className = 'pack3d-badge';
            badge.textContent = '3D FOIL · 360°';
            stageEl.appendChild(badge);
            const flipBtn = document.getElementById('flipPack3dBtn');
            if (flipBtn) {
              flipBtn.addEventListener('click', () => {
                const showingBack = pack3dApi.flipBack();
                flipBtn.textContent = showingBack ? t('flipPackFront') : t('flipPackBack');
                playTone(showingBack ? 460 : 580, 0.05, 'sine', 0.04);
              });
            }
          } else {
            // Automatic fallback to 2D CSS foil pack if WebGL context cannot be created
            const wrapEl = document.getElementById('foilPackWrap');
            if (wrapEl) {
              wrapEl.innerHTML = fallback2dHtml;
              bindSealGesture(availId);
            }
          }
        } else {
          bindSealGesture(availId);
        }
      }
    }

    renderPacksTray();
  }

  // Fixed P0 #3: Stop click bubbling from sealEl & suppress pack click after aborted partial tear!
  function bindSealGesture(packId) {
    const packEl = document.getElementById('activeFoilPack');
    const sealEl = document.getElementById('foilSeal');
    const progressEl = document.getElementById('tearProgress');
    if (!packEl || !sealEl) return;

    let dragging = false, startX = 0, moved = false, suppressPackClickUntil = 0;

    sealEl.addEventListener('click', (e) => e.stopPropagation());

    sealEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      dragging = true; moved = false; startX = e.clientX;
      try { sealEl.setPointerCapture(e.pointerId); } catch (_) {}
    });
    sealEl.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = Math.max(0, e.clientX - startX);
      if (dx > 8) moved = true;
      const pct = Math.min(100, (dx / 150) * 100);
      progressEl.style.width = pct + '%';
      packEl.style.setProperty('--tear', (pct / 100).toFixed(3));
      if (pct >= 88) {
        dragging = false;
        packEl.style.setProperty('--tear', '1');
        startOpenPack(packId, 1);
      }
    });
    const end = (e) => {
      if (!dragging) return;
      dragging = false;
      if (e) e.stopPropagation();
      if (!moved) {
        progressEl.style.width = '100%';
        packEl.style.setProperty('--tear', '1');
        startOpenPack(packId, 1);
      } else {
        suppressPackClickUntil = Date.now() + 260;
        progressEl.style.width = '0%';
        packEl.style.setProperty('--tear', '0');
      }
    };
    sealEl.addEventListener('pointerup', end);
    sealEl.addEventListener('pointercancel', end);

    // 3D Holographic Foil Pack Tilt (Fine Pointers)
    let packTiltRaf = 0, ptx = 0, pty = 0;
    packEl.addEventListener('pointermove', (e) => {
      if (dragging || prefersReducedMotion() || e.pointerType === 'touch') return;
      ptx = e.clientX; pty = e.clientY;
      if (!packTiltRaf) {
        packTiltRaf = requestAnimationFrame(() => {
          packTiltRaf = 0;
          if (!packEl.isConnected || isRipping) return;
          const r = packEl.getBoundingClientRect();
          const px = Math.max(0, Math.min(1, (ptx - r.left) / r.width));
          const py = Math.max(0, Math.min(1, (pty - r.top) / r.height));
          const rx = (0.5 - py) * 14;
          const ry = (px - 0.5) * 14;
          const ang = 112 + (px - 0.5) * 60 + (py - 0.5) * 28;
          packEl.classList.add('is-tilting');
          packEl.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(8px)`;
          packEl.style.setProperty('--pointer-x', (px * 100).toFixed(1) + '%');
          packEl.style.setProperty('--pointer-y', (py * 100).toFixed(1) + '%');
          packEl.style.setProperty('--holo-angle', ang.toFixed(1) + 'deg');
          packEl.style.setProperty('--card-opacity', '1');
        });
      }
    }, { passive: true });

    packEl.addEventListener('pointerout', (e) => {
      if (!packEl.contains(e.relatedTarget)) {
        packEl.classList.remove('is-tilting');
        packEl.style.transform = '';
        packEl.style.setProperty('--card-opacity', '0');
      }
    }, { passive: true });

    packEl.addEventListener('click', () => {
      if (Date.now() < suppressPackClickUntil) return;
      if (!isRipping) {
        progressEl.style.width = '100%';
        packEl.style.setProperty('--tear', '1');
        startOpenPack(packId, 1);
      }
    });
  }

  function renderPacksTray() {
    const tray = document.getElementById('packsTray');
    const owned = Object.keys(state.packs).filter(k => DATA.PACKS[k] && (state.packs[k] || 0) > 0);
    if (!owned.length) {
      tray.innerHTML = `<span style="font-size:11px;color:var(--ink-muted)">${t('noPacks')}</span>`;
      return;
    }
    tray.innerHTML = owned.map(pid => {
      const p = DATA.PACKS[pid];
      const name = state.lang === 'zh' ? p.nameZh : p.nameEn;
      const artUrl = ART.getPackArtUrl ? ART.getPackArtUrl(pid) : null;
      return `
        <button class="mini-pack-btn ${pid === state.selectedPack ? 'selected' : ''}" data-select-pack="${esc(pid)}">
          ${artUrl ? `<img class="mini-pack-thumb" loading="lazy" decoding="async" src="${artUrl}" alt="${esc(name)}" />` : `<span style="font-size:18px">${p.icon || '🪨'}</span>`}
          <span class="mini-pack-meta">
            <span class="mini-pack-name">${esc(name)}</span>
            <span class="mini-pack-qty">×${state.packs[pid]}</span>
          </span>
        </button>
      `;
    }).join('');
  }

  // ---------- Render: Interactive HD Pixel World Map ----------
  function renderWorldMap() {
    const totalProvs = PROVS.LIST.length;
    document.getElementById('mapTitle').textContent = t('mapTitle', { totalProvs });
    document.getElementById('mapSub').textContent = t('mapSub', { totalProvs });

    const regBar = document.getElementById('mapRegimeFilter');
    const regKeys = Object.keys(PROVS.REGIMES);
    regBar.innerHTML = `<button class="filter-chip ${mapRegime === 'all' ? 'active' : ''}" data-regime="all">${t('mapRegimeAll')}</button>` +
      regKeys.map(rk => {
        const reg = PROVS.REGIMES[rk];
        return `<button class="filter-chip ${mapRegime === rk ? 'active' : ''}" data-regime="${esc(rk)}">
          <span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${reg.color};margin-right:4px;"></span>${esc(state.lang === 'zh' ? reg.zh.split('/')[0] : reg.en.split(',')[0])}
        </button>`;
      }).join('');

    const m = getMetrics();
    const mapWrap = document.getElementById('mapCanvasWrap');
    const mapUrl = PROVS.getWorldMapDataURL();

    const pinsHtml = PROVS.LIST.map(p => {
      if (mapRegime !== 'all' && p.regime !== mapRegime) return '';
      const [xPct, yPct] = PROVS.lonLatToPct(p.lon, p.lat);
      const col = PROVS.REGIMES[p.regime].color;
      const provSpecs = DATA.SPECIMENS_BY_PROV[p.id] || [];
      const foundCount = provSpecs.filter(s => m.species.has(s.id)).length;
      const statusCls = foundCount === provSpecs.length ? 'complete' : foundCount === 0 ? 'undiscovered' : '';
      const activeCls = p.id === selectedProvId ? 'active' : '';
      return `<button class="map-pin ${statusCls} ${activeCls}" data-prov-pin="${esc(p.id)}" style="left:${xPct.toFixed(2)}%;top:${yPct.toFixed(2)}%;--pin-col:${col};" title="[${esc(p.id)}] ${esc(state.lang === 'zh' ? p.nameZh : p.nameEn)}">${esc(p.id)}</button>`;
    }).join('');

    mapWrap.innerHTML = `<img class="map-pixel-img" src="${mapUrl}" alt="HD Pixel World Geological Map" />${pinsHtml}`;
    renderMapInspector();
  }

  function renderMapInspector() {
    const p = PROVS.BY_ID[selectedProvId] || PROVS.LIST[0];
    const reg = PROVS.REGIMES[p.regime];
    const lang = state.lang;
    const m = getMetrics();
    const specs = DATA.SPECIMENS_BY_PROV[p.id] || [];
    const foundCount = specs.filter(s => m.species.has(s.id)).length;
    const canBeacon = (state.beacons || 0) > 0;

    const specsHtml = specs.map(sp => {
      const unlocked = m.species.has(sp.id);
      const canInspect = unlocked || studyMode;
      const sName = lang === 'zh' ? sp.nameZh : sp.nameEn;
      return `
        <div class="insp-spec-card ${canInspect ? '' : 'locked'}" ${canInspect ? 'role="button" tabindex="0"' : ''} data-insp-spec="${canInspect ? esc(sp.id) : ''}">
          <img class="insp-spec-art ${canInspect ? '' : 'silhouette'}${ART.hasHdArt(sp, false) ? ' hd-art' : ''}" loading="lazy" decoding="async" src="${ART.renderCardArt(sp, sp.minRarity, 0, false, 'thumb')}" alt="${esc(sName)}" />
          <div class="insp-spec-name">${canInspect ? esc(sName) : '??? ' + t('undiscovered')}</div>
        </div>
      `;
    }).join('');

    document.getElementById('mapInspector').innerHTML = `
      <div class="insp-head">
        <span class="insp-id" style="background:${reg.color}">${esc(p.id)}</span>
        <div class="insp-title">${esc(lang === 'zh' ? p.nameZh : p.nameEn)}</div>
      </div>
      <div style="font-size:10.5px;font-weight:800;color:${reg.color};">
        ● ${esc(lang === 'zh' ? reg.zh : reg.en)} · ${t('provProgress', { d: foundCount, t: specs.length })}
      </div>

      <div class="insp-row"><strong>⛰️ ${t('dossierTect')}：</strong>${esc(lang === 'zh' ? p.tectZh : p.tectEn)}</div>
      <div class="insp-row"><strong>🪨 ${t('dossierPetro')}：</strong>${esc(lang === 'zh' ? p.petroZh : p.petroEn)}</div>
      <div class="insp-row"><strong>💎 ${t('dossierMineral')}：</strong>${esc(lang === 'zh' ? p.minerZh : p.minerEn)}</div>
      <div class="insp-row"><strong>🔬 ${t('dossierMicro')}：</strong>${esc(lang === 'zh' ? p.oreMicZh : p.oreMicEn)}</div>
      <div class="insp-row"><strong>⛏️ ${t('dossierDep')}：</strong>${esc(lang === 'zh' ? p.depZh : p.depEn)}</div>

      <div class="insp-spec-grid">${specsHtml}</div>

      <button class="ten-pull-btn" style="width:100%;padding:8px 12px;font-size:12px;" data-expedition="${esc(p.id)}" ${canBeacon ? '' : 'disabled'}>
        ${canBeacon ? `${t('claimRegionPack')} (×${state.beacons})` : t('needBeacon')}
      </button>
    `;
  }

  // ---------- Render: Collection (Dex + Authentic Vault + Isolated Replica Showcase) ----------
  function renderCollection() {
    const m = getMetrics();
    const totalProvs = PROVS.LIST.length;
    const totalSpecs = DATA.SPECIMENS.length;

    document.getElementById('colTitle').textContent = t('navCollection');
    document.getElementById('colSummary').textContent = t('colSummary', {
      unique: m.uniqueCount,
      total: totalSpecs,
      provs: m.provCount,
      totalProvs,
      count: m.authenticCount,
      val: fmtPrice(m.totalValue)
    });

    document.getElementById('colRecycleWrap').innerHTML = `
      <button class="recycle-btn" data-col-recycle="1" ${m.duplicateCount > 0 ? '' : 'disabled'}>
        ${m.duplicateCount > 0 ? t('bulkSellBtn', { n: m.duplicateCount, price: fmtPrice(m.duplicateValue), shards: m.duplicateShards }) : t('bulkSellEmpty')}
      </button>
    `;

    document.getElementById('colModeGroup').innerHTML = `
      <button class="filter-chip ${colMode === 'dex' ? 'active' : ''}" data-col-mode="dex">${t('modeDex', { u: m.uniqueCount, t: totalSpecs })}</button>
      <button class="filter-chip ${colMode === 'bag' ? 'active' : ''}" data-col-mode="bag">${t('modeBag', { n: m.authenticCount })}</button>
      <button class="filter-chip ${colMode === 'showcase' ? 'active' : ''}" data-col-mode="showcase">${t('modeShowcase', { n: m.replicaCount })}</button>
    `;

    const searchEl = document.getElementById('colSearchInput');
    if (searchEl) searchEl.placeholder = t('searchPlaceholder');
    const optGroup = document.getElementById('colOptFilterGroup');
    if (optGroup) {
      optGroup.innerHTML = `
        <button class="filter-chip ${colOptFilter === 'all' ? 'active' : ''}" data-opt-mode="all">${t('optFilterAll')}</button>
        <button class="filter-chip ${colOptFilter === 'transmitted' ? 'active' : ''}" data-opt-mode="transmitted">${t('optFilterTL')}</button>
        <button class="filter-chip ${colOptFilter === 'reflected' ? 'active' : ''}" data-opt-mode="reflected">${t('optFilterRL')}</button>
      `;
    }
    const studyBtn = document.getElementById('studyModeBtn');
    if (studyBtn) {
      studyBtn.textContent = studyMode ? t('studyModeOn') : t('studyModeOff');
      studyBtn.classList.toggle('active', studyMode);
    }
    const compareBtn = document.getElementById('comparePairsBtn');
    if (compareBtn) compareBtn.textContent = t('compareBtn');

    function matchesStudyQuery(sp) {
      if (colOptFilter !== 'all' && OPTICS) {
        const opt = OPTICS.getSpecimenOptics(sp);
        if (!opt || opt.mode !== colOptFilter) return false;
      }
      const q = (colSearch || '').trim().toLowerCase();
      if (!q) return true;
      const opt = OPTICS ? OPTICS.getSpecimenOptics(sp) : null;
      const hay = [
        sp.id, sp.prov, sp.nameZh, sp.nameEn, sp.modelZh, sp.modelEn,
        sp.formula, sp.microNoteZh, sp.microNoteEn,
        opt ? Object.values(opt).join(' ') : ''
      ].join(' ').toLowerCase();
      return hay.includes(q);
    }

    const filterBar = document.getElementById('colFilterBar');
    const pagerBar = document.getElementById('colPagerBar');
    const grid = document.getElementById('collectionGrid');

    if (colMode === 'dex') {
      filterBar.style.display = 'none';
      pagerBar.innerHTML = '';

      const filteredSpecs = DATA.SPECIMENS.filter(matchesStudyQuery);
      if (!filteredSpecs.length) {
        grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">${t('emptyCol')}</div>`;
        return;
      }
      grid.innerHTML = filteredSpecs.map(sp => {
        const owned = m.bestBySpec[sp.id];
        const name = state.lang === 'zh' ? sp.nameZh : sp.nameEn;
        if (!owned && !studyMode) {
          return `
            <div class="col-card locked" role="button" tabindex="0" data-jump-locked="${esc(sp.prov)}">
              <img class="col-art silhouette${ART.hasHdArt(sp, false) ? ' hd-art' : ''}" loading="lazy" decoding="async" src="${ART.renderCardArt(sp, 'N', 0, false, 'thumb')}" alt="locked" />
              <div class="col-card-title">[${esc(sp.prov)}] ???</div>
              <div class="col-card-meta"><span>${t('undiscovered')}</span><span>📍 ${esc(sp.prov)}</span></div>
            </div>
          `;
        }
        if (!owned && studyMode) {
          const opt = OPTICS ? OPTICS.getSpecimenOptics(sp) : null;
          return `
            <div class="col-card rarity-${sp.minRarity}" role="button" tabindex="0" data-study-spec="${esc(sp.id)}">
              <div class="col-art-wrap">
                <img class="col-art${ART.hasHdArt(sp, false) ? ' hd-art' : ''}" loading="lazy" decoding="async" src="${ART.renderCardArt(sp, sp.minRarity, 0, false, 'thumb')}" alt="${esc(name)}" />
                <span class="col-price-tag">${opt && opt.mode === 'reflected' ? 'RL' : 'PPL/XPL'}</span>
              </div>
              <div class="col-card-title">[${esc(sp.prov)}] ${esc(name)}</div>
              <div class="col-card-meta">
                <span class="rarity-pill ${sp.minRarity}">${sp.minRarity}</span>
                <span>🎓 ${opt ? 'H:' + opt.mohs : ''}</span>
              </div>
            </div>
          `;
        }
        return `
          <div class="col-card rarity-${owned.rarity}" role="button" tabindex="0" data-open-uid="${esc(owned.uid)}">
            <div class="col-art-wrap">
              <img class="col-art${ART.hasHdArt(sp, false) ? ' hd-art' : ''}" loading="lazy" decoding="async" src="${ART.renderCardArt(sp, owned.rarity, owned.seed, false, 'thumb')}" alt="${esc(name)}" />
              <span class="col-price-tag ${owned.rarity}">${fmtPrice(owned.price)}</span>
            </div>
            <div class="col-card-title">[${esc(sp.prov)}] ${esc(name)}</div>
            <div class="col-card-meta">
              <span class="rarity-pill ${owned.rarity}">${owned.rarity}</span>
              <span>${owned.pts} ${t('pts')}</span>
            </div>
          </div>
        `;
      }).join('');
      return;
    }

    if (colMode === 'showcase') {
      filterBar.style.display = 'none';
      pagerBar.innerHTML = '';
      if (!m.replicaCards.length) {
        grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">${t('emptyShowcase')}</div>`;
        return;
      }
      grid.innerHTML = m.replicaCards.map(c => {
        const spec = DATA.getSpecimenById(c.specId);
        const name = state.lang === 'zh' ? spec.nameZh : spec.nameEn;
        return `
          <div class="col-card rarity-${c.rarity}" role="button" tabindex="0" data-open-uid="${esc(c.uid)}">
            <div class="col-art-wrap">
              <img class="col-art${ART.hasHdArt(spec, false) ? ' hd-art' : ''}" loading="lazy" decoding="async" src="${ART.renderCardArt(spec, c.rarity, c.seed, false, 'thumb')}" alt="${esc(name)}" />
              <span class="col-price-tag">${t('replicaTag')}</span>
            </div>
            <div class="col-card-title">[${esc(spec.prov)}] ${esc(name)}</div>
            <div class="col-card-meta">
              <span class="rarity-pill ${c.rarity}">${c.rarity}</span>
              <span>${c.pts} ${t('pts')}</span>
            </div>
          </div>
        `;
      }).join('');
      return;
    }

    // Authentic Paginated Vault Mode
    filterBar.style.display = 'flex';
    document.getElementById('favFilterGroup').innerHTML = `
      <button class="filter-chip ${!colFavOnly ? 'active' : ''}" data-fav="0">${t('filterAll')}</button>
      <button class="filter-chip ${colFavOnly ? 'active' : ''}" data-fav="1">${t('filterFav')}</button>
    `;
    const cats = [['all', t('catAll')], ['rock', t('catRock')], ['mineral', t('catMineral')], ['ore', t('catOre')], ['tectonic', t('catTectonic')]];
    document.getElementById('catFilterGroup').innerHTML = cats.map(([k, lbl]) =>
      `<button class="filter-chip ${colCat === k ? 'active' : ''}" data-cat="${k}">${lbl}</button>`
    ).join('');
    document.getElementById('rarityFilterGroup').innerHTML = ['all', 'N', 'R', 'SR', 'SSR', 'UR'].map(r =>
      `<button class="filter-chip ${colRarity === r ? 'active' : ''}" data-rar="${r}">${r === 'all' ? t('filterAll') : r}</button>`
    ).join('');

    const sortSel = document.getElementById('colSortSelect');
    sortSel.innerHTML = `
      <option value="newest" ${colSort === 'newest' ? 'selected' : ''}>${t('sortNewest')}</option>
      <option value="price" ${colSort === 'price' ? 'selected' : ''}>${t('sortPrice')}</option>
      <option value="score" ${colSort === 'score' ? 'selected' : ''}>${t('sortScore')}</option>
      <option value="oldest" ${colSort === 'oldest' ? 'selected' : ''}>${t('sortOldest')}</option>
      <option value="rarity" ${colSort === 'rarity' ? 'selected' : ''}>${t('sortRarity')}</option>
    `;

    const list = [];
    for (let i = 0; i < m.authenticCards.length; i++) {
      const c = m.authenticCards[i];
      const spRef = DATA.getSpecimenById(c.specId);
      if (!matchesStudyQuery(spRef)) continue;
      if (colFavOnly && !c.fav) continue;
      if (colCat !== 'all' && c.cat !== colCat) continue;
      if (colRarity !== 'all' && c.rarity !== colRarity) continue;
      list.push(c);
    }

    if (colSort === 'price') list.sort((a, b) => (b.price || 0) - (a.price || 0) || b.pts - a.pts);
    else if (colSort === 'score') list.sort((a, b) => b.pts - a.pts);
    else if (colSort === 'oldest') list.sort((a, b) => b.ageMa - a.ageMa);
    else if (colSort === 'rarity') list.sort((a, b) => DATA.RARITY_ORDER.indexOf(b.rarity) - DATA.RARITY_ORDER.indexOf(a.rarity) || (b.price || 0) - (a.price || 0));

    if (!list.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">${t('emptyCol')}</div>`;
      pagerBar.innerHTML = '';
      return;
    }

    const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    if (colPage > totalPages) colPage = totalPages;
    const slice = list.slice((colPage - 1) * PAGE_SIZE, colPage * PAGE_SIZE);

    grid.innerHTML = slice.map(c => {
      const spec = DATA.getSpecimenById(c.specId);
      const name = state.lang === 'zh' ? spec.nameZh : spec.nameEn;
      return `
        <div class="col-card rarity-${c.rarity}" role="button" tabindex="0" data-open-uid="${esc(c.uid)}">
          <div class="col-art-wrap">
            <img class="col-art${ART.hasHdArt(spec, false) ? ' hd-art' : ''}" loading="lazy" decoding="async" src="${ART.renderCardArt(spec, c.rarity, c.seed, false, 'thumb')}" alt="${esc(name)}" />
            <span class="col-price-tag ${c.rarity}">${fmtPrice(c.price)}</span>
          </div>
          <div class="col-card-title">${c.fav ? '♥ ' : ''}[${esc(spec.prov)}] ${esc(name)}</div>
          <div class="col-card-meta">
            <span class="rarity-pill ${c.rarity}">${c.rarity}</span>
            <span>${c.pts} ${t('pts')}</span>
            <span>${DATA.formatAge(c.ageMa, state.lang)}</span>
          </div>
        </div>
      `;
    }).join('');

    pagerBar.innerHTML = totalPages > 1 ? `
      <button class="secondary-btn" style="padding:4px 10px" data-page="-1" ${colPage <= 1 ? 'disabled' : ''}>← ${t('pagePrev')}</button>
      <span>${t('pageInfo', { p: colPage, tp: totalPages })}</span>
      <button class="secondary-btn" style="padding:4px 10px" data-page="1" ${colPage >= totalPages ? 'disabled' : ''}>${t('pageNext')} →</button>
    ` : '';
  }

  // ---------- Render: Trophies & Market (Paid Shop + Core Lab + Free Rations) ----------
  function renderTrophies() {
    document.getElementById('trophiesTitle').textContent = t('navTrophies');
    document.getElementById('trophiesSummary').textContent = t('trophiesSummary', {
      unlocked: state.trophies.length,
      total: DATA.TROPHIES.length
    });
    const medal = { bronze: '🥉', silver: '🥈', gold: '🥇', prismatic: '🌈' };
    const sorted = DATA.TROPHIES.slice().sort((a, b) => (state.trophies.includes(a.id) ? 0 : 1) - (state.trophies.includes(b.id) ? 0 : 1));
    document.getElementById('trophiesGrid').innerHTML = sorted.map(tr => {
      const u = state.trophies.includes(tr.id);
      const coinAmt = DATA.TROPHY_COINS[tr.tier] || 120;
      return `
        <div class="trophy-card ${u ? 'unlocked' : ''} tier-${tr.tier}">
          <div class="trophy-medal">${u ? medal[tr.tier] : '🔒'}</div>
          <div>
            <div class="trophy-name">${esc(state.lang === 'zh' ? tr.nameZh : tr.nameEn)}</div>
            <div class="trophy-desc">${esc(state.lang === 'zh' ? tr.descZh : tr.descEn)}</div>
            <div class="trophy-exp">${u ? '✓ ' + t('trophyUnlocked') : t('trophyReward', { exp: tr.exp, coins: fmtPrice(coinAmt) })}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderEconomyBar() {
    const m = getMetrics();
    const now = Date.now();
    const stipendSec = Math.max(0, Math.ceil(((state.nextStipendAt || 0) - now) / 1000));
    const stipendAmt = computeStipendAmount();
    const stipendReady = stipendSec <= 0;

    document.getElementById('economyBar').innerHTML = `
      <div class="econ-metrics">
        <div class="econ-stat">
          <span class="econ-lbl">🪙 ${t('econWallet')}</span>
          <span class="econ-val">${fmtPrice(state.coins || 0)}</span>
        </div>
        <div class="econ-stat">
          <span class="econ-lbl">🧩 ${t('econShards')}</span>
          <span class="econ-val" style="color:#5b21b6">${state.shards || 0}</span>
        </div>
        <div class="econ-stat">
          <span class="econ-lbl">🏷️ ${t('econVaultVal')}</span>
          <span class="econ-val gold">${fmtPrice(m.totalValue)}</span>
        </div>
      </div>
      <div class="econ-actions">
        <button class="secondary-btn" id="stipendClaimBtn" data-econ="stipend" ${stipendReady ? '' : 'disabled'} style="${stipendReady ? 'border-color:#34d399;background:#ecfdf5;color:#065f46;' : ''}">
          ${stipendReady ? t('claimStipendBtn', { price: fmtPrice(stipendAmt) }) : t('stipendWaitBtn', { time: fmtMMSS(stipendSec) })}
        </button>
        <button class="recycle-btn" data-econ="recycle" ${m.duplicateCount > 0 ? '' : 'disabled'}>
          ${m.duplicateCount > 0 ? t('bulkSellBtn', { n: m.duplicateCount, price: fmtPrice(m.duplicateValue), shards: m.duplicateShards }) : t('bulkSellEmpty')}
        </button>
      </div>
    `;
  }

  function renderMarket() {
    const cyc = getCycleInfo();
    const now = Date.now();
    const m = getMetrics();
    document.getElementById('marketTitle').textContent = t('marketTitle');
    document.getElementById('marketSubtitle').textContent = t('marketSubtitle');
    document.getElementById('marketTimer').textContent = t('refreshIn', { time: fmtMMSS(cyc.secLeft) });

    const freeDot = hasAnyFreeReady() ? `<span class="tab-dot"></span>` : '';
    document.getElementById('marketModeGroup').innerHTML = `
      <button class="filter-chip ${marketMode === 'shop' ? 'active' : ''}" data-mkt-mode="shop">${t('mktTabShop')}</button>
      <button class="filter-chip ${marketMode === 'lab' ? 'active' : ''}" data-mkt-mode="lab">${t('mktTabLab', { shards: state.shards || 0 })}</button>
      <button class="filter-chip ${marketMode === 'free' ? 'active' : ''}" data-mkt-mode="free">${t('mktTabFree')}${freeDot}</button>
    `;

    renderEconomyBar();

    if (marketMode === 'lab') {
      const missingCount = DATA.SPECIMENS.length - m.uniqueCount;
      const specsList = DATA.SPECIMENS.filter(sp => !labMissingOnly || !m.species.has(sp.id))
        .slice()
        .sort((a, b) => DATA.RARITY_ORDER.indexOf(b.minRarity) - DATA.RARITY_ORDER.indexOf(a.minRarity) || a.idx - b.idx);

      document.getElementById('marketContent').innerHTML = `
        <div class="lab-bar">
          <div class="market-block-title" style="margin:0">${t('labTitle')}</div>
          <div class="filter-group">
            <button class="filter-chip ${labMissingOnly ? 'active' : ''}" data-lab-filter="missing">${t('labFilterMissing', { n: missingCount })}</button>
            <button class="filter-chip ${!labMissingOnly ? 'active' : ''}" data-lab-filter="all">${t('labFilterAll', { n: DATA.SPECIMENS.length })}</button>
          </div>
        </div>
        ${!specsList.length
          ? `<div class="empty-state">🎉 ${state.lang === 'zh' ? '恭喜！你已点亮全部图鉴，可切换查看全部物种继续合成高品级收藏。' : 'All species discovered! Switch to All Species to craft additional copies.'}</div>`
          : `<div class="lab-grid">
              ${specsList.map(sp => {
                const owned = m.species.has(sp.id);
                const cost = DATA.SHARD_CRAFT_COST[sp.minRarity] || 35;
                const canCraft = (state.shards || 0) >= cost;
                const sName = state.lang === 'zh' ? sp.nameZh : sp.nameEn;
                return `
                  <div class="lab-card ${owned ? 'owned' : ''}">
                    <div>
                      <div class="col-art-wrap">
                        <img class="col-art${ART.hasHdArt(sp, false) ? ' hd-art' : ''}" loading="lazy" decoding="async" src="${ART.renderCardArt(sp, sp.minRarity, 0, false, 'thumb')}" alt="${esc(sName)}" />
                        <span class="col-price-tag ${sp.minRarity}">${owned ? t('labOwnedBadge') : t('labMissingBadge')}</span>
                      </div>
                      <div class="col-card-title" style="margin-top:5px">[${esc(sp.prov)}] ${esc(sName)}</div>
                      <div class="col-card-meta" style="margin-top:2px">
                        <span class="rarity-pill ${sp.minRarity}">${sp.minRarity}+</span>
                        <span>🧩 ${cost}</span>
                      </div>
                    </div>
                    <button class="craft-btn" data-craft-spec="${esc(sp.id)}" ${canCraft ? '' : 'disabled'}>
                      ${t('craftBtn', { cost })}
                    </button>
                  </div>
                `;
              }).join('')}
            </div>`
        }
      `;
      return;
    }

    if (marketMode === 'shop') {
      const flashPack = DATA.PACKS[cyc.flashPackId];
      const flashOrig = DATA.PACK_PRICES[cyc.flashPackId] || 460;
      const flashPrice = Math.round((flashOrig * 0.8) / 10) * 10;
      const flashSold = state.flashBoughtCycle === cyc.cycleId;

      function shopPackCard(itemKey, icon, name, sub, desc, color1, color2, price, oldPrice, isFlash, soldOut) {
        const canAfford = (state.coins || 0) >= price;
        const ripLabel = itemKey === 'beacon' ? `🗺️ ${t('goMap')}` : t('buyAndRipBtn');
        const pArt = ART.getPackArtUrl ? ART.getPackArtUrl(itemKey) : null;
        return `
          <div class="market-card ${isFlash ? 'flash-deal' : ''}">
            <div>
              <div class="market-banner" style="background:linear-gradient(135deg, ${color1}, ${color2})">
                ${pArt ? `<img class="market-pack-thumb" loading="lazy" decoding="async" src="${pArt}" alt="${esc(name)}" />` : `<div class="market-icon">${icon}</div>`}
                <div style="min-width:0;padding-right:4px;">
                  <div class="market-name">${esc(name)}</div>
                  <div class="market-sub">${esc(sub)}</div>
                </div>
                <div class="market-price-pill">
                  ${oldPrice ? `<span class="old-price">${fmtPrice(oldPrice)}</span>` : ''}${fmtPrice(price)}
                </div>
              </div>
              <p class="market-desc">${esc(desc)}</p>
            </div>
            ${soldOut
              ? `<button class="claim-btn" disabled>${t('flashSold')}</button>`
              : `<div class="shop-btn-row">
                  <button class="claim-btn" data-buy-item="${esc(itemKey)}" data-flash="${isFlash ? '1' : '0'}" ${canAfford ? '' : 'disabled'}>${t('buyPackBtn', { price: fmtPrice(price) })}</button>
                  <button class="claim-btn rip-now" data-buy-item="${esc(itemKey)}" data-flash="${isFlash ? '1' : '0'}" data-rip="1" ${canAfford ? '' : 'disabled'}>${ripLabel}</button>
                </div>`
            }
          </div>
        `;
      }

      const fName = state.lang === 'zh' ? flashPack.nameZh : flashPack.nameEn;
      const fDesc = state.lang === 'zh' ? flashPack.descZh : flashPack.descEn;
      const fSub = `${t('flashTag')} · ${t('cardsPerPack', { n: flashPack.count })}`;

      const standardOrder = ['basic', 'soul', 'craton', 'subduction', 'rift', 'basin', 'collision', 'ocean', 'china', 'golden'];
      const catalogCards = [
        shopPackCard('basic10', '📦', t('basic10Name'), state.lang === 'zh' ? '十连特惠 · 必出R+' : '10× Box · R+ Pity', t('basic10Desc'), '#1e3a8a', '#0f172a', DATA.PACK_PRICES.basic10, DATA.PACK_PRICES.basic * 10, false, false),
        shopPackCard('beacon', '🧭', t('beaconShopName'), state.lang === 'zh' ? '定向勘探 · 2张R+' : 'Map Pin · 2× R+', t('beaconShopDesc'), '#0369a1', '#172554', DATA.PACK_PRICES.beacon, null, false, false),
        ...standardOrder.map(pid => {
          const p = DATA.PACKS[pid];
          const nm = state.lang === 'zh' ? p.nameZh : p.nameEn;
          const tg = state.lang === 'zh' ? p.tagZh : p.tagEn;
          const ds = state.lang === 'zh' ? p.descZh : p.descEn;
          const ownedN = state.packs[pid] || 0;
          const subTxt = `${tg} · ${t('cardsPerPack', { n: p.count })}${ownedN > 0 ? ` · ${t('ownedStock', { n: ownedN })}` : ''}`;
          return shopPackCard(pid, p.icon || '🪨', nm, subTxt, ds, p.color1, p.color2, DATA.PACK_PRICES[pid], null, false, false);
        })
      ].join('');

      document.getElementById('marketContent').innerHTML = `
        <div class="market-block">
          <div class="market-block-title">${t('flashTitle')}</div>
          <div class="market-grid">
            ${shopPackCard(cyc.flashPackId, flashPack.icon || '⚡', fName, fSub, fDesc, flashPack.color1, flashPack.color2, flashPrice, flashOrig, true, flashSold)}
          </div>
        </div>
        <div class="market-block">
          <div class="market-block-title">${t('shopTitle')}</div>
          <div class="market-grid">${catalogCards}</div>
        </div>
      `;
      return;
    }

    // Free Timed Rations & Milestones Mode
    const basic = DATA.PACKS.basic;
    const gold = DATA.PACKS.golden;
    const basicWaitSec = Math.max(0, Math.ceil(((state.nextFreeBasicAt || 0) - now) / 1000));
    const rotWaitSec = Math.max(0, Math.ceil(((state.nextFreeRotAt || 0) - now) / 1000));
    const lv5U = state.level >= 5, lv5C = !!state.milestoneClaimed.lv5;
    const lv10U = state.level >= 10, lv10C = !!state.milestoneClaimed.lv10;
    const lv15U = state.level >= 15, lv15C = !!state.milestoneClaimed.lv15;

    function freeCard(pack, qty, bonusTxt, key, label, dis, timerId = '') {
      const name = state.lang === 'zh' ? pack.nameZh : pack.nameEn;
      const desc = state.lang === 'zh' ? pack.descZh : pack.descEn;
      const tag = state.lang === 'zh' ? pack.tagZh : pack.tagEn;
      const pArt = ART.getPackArtUrl ? ART.getPackArtUrl(pack.id) : null;
      return `
        <div class="market-card">
          <div>
            <div class="market-banner" style="background:linear-gradient(135deg, ${pack.color1}, ${pack.color2})">
              ${pArt ? `<img class="market-pack-thumb" loading="lazy" decoding="async" src="${pArt}" alt="${esc(name)}" />` : `<div class="market-icon">${pack.icon || '🪨'}</div>`}
              <div>
                <div class="market-name">${esc(name)} ${qty > 1 ? `×${qty}` : ''}${bonusTxt ? ` + ${bonusTxt}` : ''}</div>
                <div class="market-sub">${esc(tag)} · ${t('cardsPerPack', { n: pack.count })}</div>
              </div>
            </div>
            <p class="market-desc">${esc(desc)}</p>
          </div>
          <button class="claim-btn" ${timerId ? `id="${timerId}"` : ''} data-mkt="${esc(key)}" ${dis ? 'disabled' : ''}>${esc(label)}</button>
        </div>
      `;
    }

    document.getElementById('marketContent').innerHTML = `
      <div class="market-block">
        <div class="market-block-title">${t('milestoneTitle')}</div>
        <div class="market-grid">
          ${freeCard(
            basic, 3, '', 'basic_3',
            basicWaitSec > 0 ? t('cooldownWait', { time: fmtMMSS(basicWaitSec) }) : `${t('claimFree')} (×3)`,
            basicWaitSec > 0,
            'freeBasicBtn'
          )}
          ${freeCard(gold, 1, fmtPrice(600), 'lv5', lv5C ? t('claimed') : lv5U ? `${t('claimFree')} (Lv 5)` : t('lockedLv', { lv: 5 }), !lv5U || lv5C)}
          ${freeCard(gold, 2, fmtPrice(1500), 'lv10', lv10C ? t('claimed') : lv10U ? `${t('claimFree')} (Lv 10)` : t('lockedLv', { lv: 10 }), !lv10U || lv10C)}
          ${freeCard(gold, 2, `🧭×2 + ${fmtPrice(2500)}`, 'lv15', lv15C ? t('claimed') : lv15U ? `${t('claimFree')} (Lv 15)` : t('lockedLv', { lv: 15 }), !lv15U || lv15C)}
        </div>
      </div>
      <div class="market-block">
        <div class="market-block-title">${t('rotatingTitle')}</div>
        <div class="market-grid">
          ${cyc.freeShelf.map((pid, idx) => freeCard(
            DATA.PACKS[pid], 1, '', 'rot_' + pid,
            rotWaitSec > 0 ? t('cooldownWait', { time: fmtMMSS(rotWaitSec) }) : t('claimFree'),
            rotWaitSec > 0,
            'freeRotBtn_' + idx
          )).join('')}
        </div>
      </div>
    `;
  }

  // ---------- Modals: Card, Rank, Drop Rates, Soul, Gift, Save & Ore Microscopy Quiz ----------
  function openCardModal(card) {
    showModal(
      `${buildSpecimenCardHTML(card, false, false)}
       <div style="text-align:center;margin-top:8px;">
         <button class="primary-btn" data-close-modal="1">${t('close')}</button>
       </div>`,
      true
    );
  }

  function openRankModal(title, rankInfo, desc) {
    showModal(`
      <div class="modal-title">${esc(title)}</div>
      <div class="rank-big">#${rankInfo.rank.toLocaleString()}</div>
      <div class="modal-desc" style="margin-bottom:4px">${t('rankOf')}</div>
      <div class="rank-pct">${t('abovePct', { pct: rankInfo.above })}</div>
      <p class="modal-desc">${esc(desc)}</p>
      <div class="modal-actions">
        <button class="primary-btn" data-close-modal="1">${t('close')}</button>
      </div>
    `);
  }

  function openDropRatesModal() {
    const rates = DATA.getDropRates(state.level, 'N');
    showModal(`
      <div class="modal-title">${t('dropModalTitle', { lv: state.level })}</div>
      <p class="modal-desc">${t('dropModalNote', {
        ssr: state.pitySSR || 0,
        ssrMax: DATA.PITY_SSR_LIMIT,
        ur: state.pityUR || 0,
        urMax: DATA.PITY_UR_LIMIT
      })}</p>
      ${DATA.RARITY_ORDER.map(r => `<div class="rate-row"><span class="rarity-pill ${r}">${r}</span><span>${(rates[r] * 100).toFixed(2)}%</span></div>`).join('')}
      <div class="modal-actions"><button class="primary-btn" data-close-modal="1">${t('close')}</button></div>
    `);
  }

  function openStudyCardModal(spec) {
    if (!spec) return;
    const mockCard = {
      uid: 'study_' + spec.id,
      specId: spec.id,
      prov: spec.prov,
      cat: spec.cat,
      rarity: spec.minRarity,
      pts: 100,
      specNo: 1,
      ageMa: spec.ageMa[0],
      stats: {
        hardness: spec.base[0], depth: spec.base[1], age: spec.base[2],
        luster: spec.base[3], rarity: spec.base[4], science: spec.base[5]
      },
      talents: (spec.traits || []).map(id => ({ id, tier: spec.minRarity === 'N' ? 'R' : spec.minRarity })),
      seed: 0,
      fav: false,
      price: 0
    };
    showModal(
      `${buildSpecimenCardHTML(mockCard, false, false, true)}
       <div style="text-align:center;margin-top:8px;">
         <button class="primary-btn" data-close-modal="1">${t('close')}</button>
       </div>`,
      true
    );
  }

  function openConfusablePairsModal(pairIdx = activeCompareIdx) {
    if (!OPTICS || !OPTICS.CONFUSABLE_PAIRS.length) return;
    activeCompareIdx = Math.max(0, Math.min(OPTICS.CONFUSABLE_PAIRS.length - 1, pairIdx));
    const pair = OPTICS.CONFUSABLE_PAIRS[activeCompareIdx];
    const spA = DATA.getSpecimenById(pair.a);
    const spB = DATA.getSpecimenById(pair.b);
    const isZh = state.lang === 'zh';

    function renderSide(sp) {
      const nm = isZh ? sp.nameZh : sp.nameEn;
      const imgUrl = ART.renderCardArt(sp, sp.minRarity, 0, false, 'full');
      const isHd = ART.hasHdArt(sp, false);
      return `
        <div class="compare-card">
          <img class="compare-img${isHd ? ' hd-art' : ''}" src="${imgUrl}" alt="${esc(nm)}" data-compare-zoom="${esc(sp.id)}" title="${esc(t('clickToZoom'))}" />
          <div class="compare-name">[${esc(sp.prov)}] ${esc(nm)}</div>
          <div class="compare-formula">🧪 ${esc(sp.formula)}</div>
          ${OPTICS.buildOpticsPanelHTML(sp, state.lang)}
        </div>
      `;
    }

    showModal(`
      <div class="modal-title">${esc(t('compareTitle'))}</div>
      <div class="compare-tabs" id="compareTabsWrap">
        ${OPTICS.CONFUSABLE_PAIRS.map((p, idx) => `
          <button class="filter-chip ${idx === activeCompareIdx ? 'active' : ''}" data-compare-tab="${idx}">
            ${esc((isZh ? p.titleZh : p.titleEn).split('：').pop())}
          </button>
        `).join('')}
      </div>
      <div class="compare-grid" id="compareCardsGrid">
        ${renderSide(spA)}
        ${renderSide(spB)}
      </div>
      <div class="compare-diff-box">
        <strong>${esc(t('compareDiffLabel'))}</strong>
        ${esc(isZh ? pair.keyDiffZh : pair.keyDiffEn)}
      </div>
      <div class="modal-actions">
        <button class="primary-btn" data-close-modal="1">${t('close')}</button>
      </div>
    `, false, 'wide-modal');

    document.getElementById('compareTabsWrap').addEventListener('click', (e) => {
      const b = e.target.closest('[data-compare-tab]');
      if (!b) return;
      openConfusablePairsModal(Number(b.getAttribute('data-compare-tab')));
    });
    document.getElementById('compareCardsGrid').addEventListener('click', (e) => {
      const img = e.target.closest('[data-compare-zoom]');
      if (!img) return;
      const sp = DATA.getSpecimenById(img.getAttribute('data-compare-zoom'));
      openLightbox({ spec: sp, rarity: sp.minRarity, seed: 0, ageMa: sp.ageMa[0], isMicro: false, hideIdentity: false });
    });
  }

  // 🔬 Interactive Optical & Ore Microscopy Identification Quiz v2 (Zero-Spoiler + Progressive Hints + Mistake Book!)
  function openMicroQuizModal() {
    const now = Date.now();
    if (now >= (state.quizWindowResetAt || 0)) {
      state.quizWindowResetAt = now + DATA.QUIZ_COOLDOWN_SEC * 1000;
      state.quizUsedInWindow = 0;
      scheduleSave();
    }
    const rewardedLeft = Math.max(0, DATA.QUIZ_MAX_REWARDED - (state.quizUsedInWindow || 0));
    const resetSec = Math.max(1, Math.ceil(((state.quizWindowResetAt || 0) - now) / 1000));
    const mistakes = Array.isArray(state.quizMistakes) ? state.quizMistakes.filter(id => !!DATA.SPECIMEN_BY_ID[id]) : [];
    const mastered = Array.isArray(state.quizMastered) ? state.quizMastered : [];

    if (quizReviewOnly && !mistakes.length) {
      quizReviewOnly = false;
      showToast(t('quizEmptyMistakes'), 'green');
    }

    const pool = quizReviewOnly ? mistakes.map(id => DATA.SPECIMEN_BY_ID[id]) : DATA.SPECIMENS.slice();
    const target = pool[(Math.random() * pool.length) | 0];

    const others = DATA.SPECIMENS.filter(s => s.id !== target.id);
    for (let i = others.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      const tmp = others[i]; others[i] = others[j]; others[j] = tmp;
    }
    const distractors = [];
    for (let i = 0; i < others.length && distractors.length < 3; i++) {
      if (others[i].micro !== target.micro || distractors.length >= 2) distractors.push(others[i]);
    }
    const options = [target, ...distractors];
    for (let i = options.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      const tmp = options[i]; options[i] = options[j]; options[j] = tmp;
    }

    const microImg = ART.renderCardArt(target, 'SR', 0, true);
    const blindClue = OPTICS ? OPTICS.getBlindClue(target, state.lang) : (state.lang === 'zh' ? target.microNoteZh : target.microNoteEn);
    const opticsHtml = OPTICS ? OPTICS.buildOpticsPanelHTML(target, state.lang) : '';
    const subLine = rewardedLeft > 0
      ? t('quizSub', { left: rewardedLeft, max: DATA.QUIZ_MAX_REWARDED })
      : t('quizPracticeSub', { time: fmtMMSS(resetSec) });

    showModal(`
      <div class="modal-title">${t('quizTitle')}</div>
      <div class="quiz-mode-bar">
        <div class="filter-group" id="quizBankToggle">
          <button class="filter-chip ${!quizReviewOnly ? 'active' : ''}" data-qbank="all">${esc(t('quizAllBank'))}</button>
          <button class="filter-chip ${quizReviewOnly ? 'active' : ''}" data-qbank="mistakes" ${mistakes.length ? '' : 'disabled'}>${esc(t('quizMistakeBank', { n: mistakes.length }))}</button>
        </div>
        <span class="quiz-mastery-pill">${esc(t('quizMasteryStat', { m: mastered.length, t: DATA.SPECIMENS.length, w: mistakes.length }))}</span>
      </div>
      <p class="modal-desc" style="margin-bottom:7px">${esc(subLine)}</p>
      <div class="quiz-art-frame" id="quizArtZoom" role="button" tabindex="0" title="${esc(t('clickToZoom'))}">
        <img class="quiz-art-img${ART.hasHdArt(target, true) ? ' hd-art' : ''}" id="quizMicroImg" src="${microImg}" alt="Ore Microscope Polished Section" />
        <span class="lens-scale-tag">${t('microLensBadge')}</span>
      </div>
      <div class="stage-rotator-bar">
        <span class="stage-lbl">${esc(t('stageAngleLabel'))}</span>
        <input type="range" class="stage-slider" id="quizStageSlider" min="0" max="360" value="45" />
        <span class="stage-deg" id="quizStageDeg">45°</span>
      </div>
      <div class="quiz-hint-bar">
        <button class="quiz-hint-btn" id="quizRevealOpticsBtn">${esc(t('quizHintOptics'))}</button>
        <button class="quiz-hint-btn" id="quizRevealDescBtn">${esc(t('quizHintDesc'))}</button>
      </div>
      <div id="quizOpticsSlot" style="display:none">${opticsHtml}</div>
      <div class="quiz-clue-box" id="quizClueSlot" style="display:none">
        <strong>${t('quizClueLabel')}</strong>${esc(blindClue)}
      </div>
      ${rewardedLeft > 0 ? `<div style="font-size:10.5px;font-weight:800;color:#34d399;margin-bottom:6px;">🎁 ${t('quizRewardHint', { coins: fmtPrice(140), shards: 2, exp: 2 })} · ${esc(t('quizBonusHint'))}</div>` : ''}
      <div class="quiz-opts" id="quizOptsWrap">
        ${options.map(opt => {
          const optName = state.lang === 'zh' ? opt.nameZh : opt.nameEn;
          const optModel = state.lang === 'zh' ? opt.modelZh : opt.modelEn;
          return `<button class="quiz-opt-btn" data-quiz-pick="${esc(opt.id)}">[${esc(opt.prov)}] ${esc(optName)} <span style="font-weight:600;color:var(--ink-muted);font-size:10.5px;">· ${esc(optModel)}</span></button>`;
        }).join('')}
      </div>
      <div id="quizFeedbackSlot"></div>
      <div class="modal-actions">
        <button class="secondary-btn" data-close-modal="1">${t('close')}</button>
        <button class="primary-btn" id="quizNextRoundBtn" style="display:none">${t('quizNextBtn')}</button>
      </div>
    `);

    let answered = false;
    let hintsUsed = 0;

    document.getElementById('quizBankToggle').addEventListener('click', (e) => {
      const b = e.target.closest('[data-qbank]');
      if (!b || b.disabled) return;
      quizReviewOnly = b.getAttribute('data-qbank') === 'mistakes';
      openMicroQuizModal();
    });

    const qSlider = document.getElementById('quizStageSlider');
    const qDeg = document.getElementById('quizStageDeg');
    const qImg = document.getElementById('quizMicroImg');
    if (qSlider && qImg && OPTICS) {
      qSlider.addEventListener('input', () => {
        const deg = Number(qSlider.value) || 0;
        const fx = OPTICS.computeStageOpticalFilter(target, deg);
        qImg.style.filter = fx.filter;
        if (qDeg) qDeg.textContent = `${deg}° ${fx.note}`;
      });
    }

    const revOptBtn = document.getElementById('quizRevealOpticsBtn');
    if (revOptBtn) {
      revOptBtn.onclick = () => {
        hintsUsed++;
        revOptBtn.disabled = true;
        document.getElementById('quizOpticsSlot').style.display = 'block';
      };
    }
    const revDescBtn = document.getElementById('quizRevealDescBtn');
    if (revDescBtn) {
      revDescBtn.onclick = () => {
        hintsUsed++;
        revDescBtn.disabled = true;
        document.getElementById('quizClueSlot').style.display = 'block';
      };
    }

    const quizZoomEl = document.getElementById('quizArtZoom');
    if (quizZoomEl) {
      quizZoomEl.onclick = () => {
        openLightbox({
          spec: target,
          rarity: 'SR',
          seed: 0,
          ageMa: target.ageMa[0],
          isMicro: true,
          hideIdentity: true
        });
      };
    }

    document.getElementById('quizOptsWrap').addEventListener('click', (e) => {
      if (answered) return;
      const btn = e.target.closest('[data-quiz-pick]');
      if (!btn) return;
      answered = true;
      const pickedId = btn.getAttribute('data-quiz-pick');
      const isRight = pickedId === target.id;
      const targetName = state.lang === 'zh' ? target.nameZh : target.nameEn;

      // Always reveal full optical reference after answering for learning reinforcement!
      document.getElementById('quizOpticsSlot').style.display = 'block';
      document.getElementById('quizClueSlot').style.display = 'block';

      document.querySelectorAll('#quizOptsWrap .quiz-opt-btn').forEach(b => {
        b.disabled = true;
        const bid = b.getAttribute('data-quiz-pick');
        if (bid === target.id) b.classList.add('correct');
        else if (bid === pickedId) b.classList.add('wrong');
      });

      const fb = document.getElementById('quizFeedbackSlot');
      state.microViews = (state.microViews || 0) + 1;

      if (isRight) {
        state.quizCorrect = (state.quizCorrect || 0) + 1;
        state.quizMistakes = (state.quizMistakes || []).filter(id => id !== target.id);
        if (!(state.quizMastered || []).includes(target.id)) {
          state.quizMastered = [...(state.quizMastered || []), target.id];
        }
        if (rewardedLeft > 0) {
          state.quizUsedInWindow = (state.quizUsedInWindow || 0) + 1;
          const coinGain = hintsUsed === 0 ? 180 : 140;
          addCoins(coinGain);
          addShards(2);
          addExp(2);
          playCoinSound();
          fb.innerHTML = `<div class="quiz-feedback ok">${esc(t('quizCorrectReward', { name: targetName, coins: fmtPrice(coinGain), shards: 2, exp: 2 }))}</div>`;
        } else {
          playTone(783.99, 0.14, 'sine', 0.06);
          fb.innerHTML = `<div class="quiz-feedback ok">${esc(t('quizCorrectPractice', { name: targetName }))}</div>`;
        }
      } else {
        if (!(state.quizMistakes || []).includes(target.id)) {
          state.quizMistakes = [...(state.quizMistakes || []), target.id];
        }
        playTone(246.94, 0.18, 'sawtooth', 0.05);
        fb.innerHTML = `<div class="quiz-feedback err">${esc(t('quizWrong', { name: targetName }))}</div>`;
      }

      checkTrophies();
      scheduleSave();
      renderAll();
      const nextBtn = document.getElementById('quizNextRoundBtn');
      nextBtn.style.display = 'inline-block';
      nextBtn.focus();
    });

    document.getElementById('quizNextRoundBtn').onclick = () => openMicroQuizModal();
  }

  function openChestAction() {
    if (state.chests <= 0) { showToast(t('noChests')); return; }
    state.chests -= 1;
    state.chestsOpened += 1;
    const gotBeacon = Math.random() < 0.40;
    if (gotBeacon) state.beacons = (state.beacons || 0) + 1;
    const bonusCoins = 220;
    const bonusShards = 5;
    addCoins(bonusCoins);
    addShards(bonusShards);
    const pool = ['craton', 'subduction', 'collision', 'rift', 'basin', 'ocean', 'china'];
    const picked = pool[(Math.random() * pool.length) | 0];
    const p = DATA.PACKS[picked];
    state.packs[picked] = (state.packs[picked] || 0) + 1;
    state.packs.basic = (state.packs.basic || 0) + 2;
    state.selectedPack = picked;
    const pName = state.lang === 'zh' ? p.nameZh : p.nameEn;
    showToast(t('toastChestOpened', { reward: `${pName} ×1 + Basic ×2 + ${fmtPrice(bonusCoins)} + ${bonusShards}🧩${gotBeacon ? ' + 🧭×1' : ''}` }), 'gold');
    playRevealSound('SR');
    checkTrophies();
    scheduleSave();
    renderAll();
  }

  function openSoulModal(packId) {
    showModal(`
      <div class="modal-title">🧭 ${t('soulTitle')}</div>
      <p class="modal-desc">${t('soulSubtitle')}</p>
      <input class="text-input" id="soulNameInput" type="text" maxlength="24" placeholder="${esc(t('soulPlaceholder'))}" />
      <div class="modal-actions">
        <button class="secondary-btn" data-close-modal="1">${t('close')}</button>
        <button class="primary-btn" id="submitSoulBtn">${t('soulSubmit')}</button>
      </div>
    `);
    const inp = document.getElementById('soulNameInput');
    setTimeout(() => inp.focus(), 30);
    const go = () => {
      const val = inp.value.trim();
      if (!val) { inp.focus(); return; }
      closeModal();
      startOpenPack(packId, 1, val);
    };
    document.getElementById('submitSoulBtn').onclick = go;
    inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
  }

  function openGiftModal() {
    if (state.giftsToday.date !== todayStr()) state.giftsToday = { date: todayStr(), count: 0 };
    const left = Math.max(0, 2 - state.giftsToday.count);
    showModal(`
      <div class="modal-title">🎁 ${t('giftTitle')}</div>
      <p class="modal-desc">${t('giftDailyDesc', { left })}</p>
      <button class="claim-btn" id="claimDailyGiftBtn" ${left <= 0 ? 'disabled' : ''}>${t('claimGiftBtn')} (+${fmtPrice(120)})</button>
      <hr style="border:none;border-top:1px solid var(--border);margin:12px 0;" />
      <div class="modal-title" style="font-size:14px">${t('giftCodeTitle')}</div>
      <input class="text-input" id="giftCodeInput" placeholder="${esc(t('giftCodePlaceholder'))}" />
      <div class="modal-actions">
        <button class="secondary-btn" data-close-modal="1">${t('close')}</button>
        <button class="primary-btn" id="importCodeBtn">${t('giftImportBtn')}</button>
      </div>
    `);

    document.getElementById('claimDailyGiftBtn').onclick = () => {
      if (state.giftsToday.count >= 2) { showToast(t('toastGiftDone')); return; }
      state.giftsToday.count += 1;
      const card = DATA.generateCard('basic', state.level, null);
      state.cards.unshift(card);
      cardByUid.set(card.uid, card);
      addCoins(120);
      metricsDirty = true;
      addExp(DATA.RARITY_EXP[card.rarity] || 1);
      checkTrophies();
      closeModal();
      triggerRarityFlash(card.rarity);
      playRevealSound(card.rarity);
      openCardModal(card);
      renderAll();
    };

    document.getElementById('importCodeBtn').onclick = () => {
      const decoded = DATA.decodeCardCode(document.getElementById('giftCodeInput').value);
      if (!decoded) { showToast(t('toastInvalidCode')); return; }
      if (decoded.codeSig && state.importedCodes.includes(decoded.codeSig)) {
        showToast(t('toastDuplicateCode'));
        return;
      }
      if (decoded.codeSig) state.importedCodes.push(decoded.codeSig);
      state.cards.unshift(decoded);
      cardByUid.set(decoded.uid, decoded);
      metricsDirty = true;
      scheduleSave();
      closeModal();
      openCardModal(decoded);
      renderAll();
    };
  }

  function openAboutModal() {
    showModal(`
      <div class="modal-title">💾 ${t('aboutTitle')}</div>
      <p class="modal-desc">${t('aboutDesc')}</p>
      <div style="display:flex;flex-direction:column;gap:7px;">
        <button class="secondary-btn" id="exportSaveBtn">⬇️ ${t('exportSave')}</button>
        <button class="secondary-btn" id="importSaveBtn">⬆️ ${t('importSave')}</button>
        <input type="file" id="importFileInput" accept=".json" style="display:none" />
        <button class="secondary-btn" id="resetSaveBtn" style="color:#dc2626;border-color:#fecaca;">🗑️ ${t('resetSave')}</button>
      </div>
      <div class="modal-actions"><button class="primary-btn" data-close-modal="1">${t('close')}</button></div>
    `);
    document.getElementById('exportSaveBtn').onclick = () => {
      flushSave();
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `geo-atlas-v2-${todayStr()}.json`; a.click();
      URL.revokeObjectURL(url);
    };
    document.getElementById('importSaveBtn').onclick = () => document.getElementById('importFileInput').click();
    document.getElementById('importFileInput').onchange = (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.cards)) {
            showToast(t('toastInvalidCode'));
            return;
          }
          state = normalizeState(parsed);
          document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
          applyTheme();
          packSession = null;
          rebuildUidIndex();
          flushSave();
          closeModal();
          showToast(t('toastImported'), 'green');
          renderAll();
        } catch (err) { showToast(t('toastInvalidCode')); }
      };
      reader.readAsText(f);
    };
    document.getElementById('resetSaveBtn').onclick = () => {
      openConfirmModal({
        title: t('resetSave'),
        message: t('resetConfirm'),
        confirmLabel: t('resetSave'),
        danger: true,
        onConfirm: () => {
          const keepLang = state.lang;
          state = defaultState();
          state.lang = keepLang;
          packSession = null;
          rebuildUidIndex();
          flushSave();
          renderAll();
        }
      });
    };
  }

  // ---------- Tab Switching & Render ----------
  function switchTab(tab) {
    activeTab = tab;
    if (tab !== 'home' && typeof window !== 'undefined' && window.GEO_PACK3D) {
      window.GEO_PACK3D.unmount();
    }
    document.querySelectorAll('.nav-tab').forEach(b => b.classList.toggle('active', b.getAttribute('data-tab') === tab));
    document.querySelectorAll('.mob-nav-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-tab') === tab));
    document.querySelectorAll('.view-panel').forEach(p => p.classList.toggle('active', p.id === 'view-' + tab));
    renderAll();
  }

  // ---------- Fullscreen Specimen Loupe Lightbox (Wheel / Pinch Zoom + Drag Pan) ----------
  const lbBackdrop = document.getElementById('lightboxBackdrop');
  const lbStage = document.getElementById('lightboxStage');
  const lbImg = document.getElementById('lbImg');
  const lbTitle = document.getElementById('lbTitle');
  const lbProv = document.getElementById('lbProv');
  const lbRarity = document.getElementById('lbRarity');
  const lbFormula = document.getElementById('lbFormula');
  const lbAge = document.getElementById('lbAge');
  const lbQuote = document.getElementById('lbQuote');
  const lbHint = document.getElementById('lbHint');
  const lbScaleTag = document.getElementById('lbScaleTag');
  const lbLensBtn = document.getElementById('lbLensBtn');
  const lbZoomBtn = document.getElementById('lbZoomBtn');
  const lbCloseBtn = document.getElementById('lbCloseBtn');

  let lbState = null;
  let lbScale = 1, lbTx = 0, lbTy = 0;
  let lbLastFocus = null;
  const lbPointers = new Map();
  let lbPinchStartDist = 0, lbPinchStartScale = 1;
  let lbDragStartX = 0, lbDragStartY = 0, lbDragBaseTx = 0, lbDragBaseTy = 0;
  let lbMovedDuringPointer = false;

  function applyLightboxTransform() {
    if (!lbImg || !lbStage) return;
    const maxPanX = lbStage.clientWidth ? ((lbScale - 1) * lbStage.clientWidth) / 2 : 0;
    const maxPanY = lbStage.clientHeight ? ((lbScale - 1) * lbStage.clientHeight) / 2 : 0;
    lbTx = Math.max(-maxPanX, Math.min(maxPanX, lbTx));
    lbTy = Math.max(-maxPanY, Math.min(maxPanY, lbTy));
    lbImg.style.transform = `translate3d(${lbTx.toFixed(1)}px, ${lbTy.toFixed(1)}px, 0) scale(${lbScale.toFixed(3)})`;
    lbStage.classList.toggle('is-zoomed', lbScale > 1.02);
    if (lbZoomBtn) {
      lbZoomBtn.textContent = lbScale > 1.05 ? t('zoomReset') : t('zoomIn');
      lbZoomBtn.classList.toggle('active', lbScale > 1.05);
    }
  }

  function resetLightboxZoom() {
    lbScale = 1; lbTx = 0; lbTy = 0;
    applyLightboxTransform();
  }

  function renderLightboxContent() {
    if (!lbState || !lbImg) return;
    const { spec, rarity, seed, ageMa, isMicro, hideIdentity } = lbState;
    const safeR = DATA.RARITY_ORDER.includes(rarity) ? rarity : 'N';
    const isHd = ART.hasHdArt(spec, isMicro);
    const url = ART.renderCardArt(spec, safeR, seed, isMicro, 'full');
    const prov = PROVS.BY_ID[spec.prov] || PROVS.LIST[0];

    lbImg.src = url;
    lbImg.alt = hideIdentity ? 'Ore Microscopy Polished Section' : (state.lang === 'zh' ? spec.nameZh : spec.nameEn);
    lbImg.classList.toggle('hd-art', isHd);

    if (lbRarity) {
      lbRarity.textContent = hideIdentity ? '🔬' : safeR;
      lbRarity.className = 'rarity-pill ' + (hideIdentity ? 'R' : safeR);
    }
    if (lbProv) lbProv.textContent = hideIdentity ? 'RL-PPL/XPL' : `[${spec.prov}] ${state.lang === 'zh' ? prov.nameZh : prov.nameEn}`;
    if (lbTitle) lbTitle.textContent = hideIdentity ? t('quizTitle') : (state.lang === 'zh' ? spec.nameZh : spec.nameEn);
    if (lbFormula) lbFormula.textContent = hideIdentity ? t('microLensBadge') : `🧪 ${spec.formula}`;
    if (lbAge) lbAge.textContent = hideIdentity ? '' : DATA.formatAge(ageMa, state.lang);
    if (lbQuote) lbQuote.textContent = hideIdentity ? '' : `“${state.lang === 'zh' ? spec.quoteZh : spec.quoteEn}”`;
    if (lbHint) lbHint.textContent = t('zoomHint');
    if (lbScaleTag) {
      lbScaleTag.textContent = t('microLensBadge');
      lbScaleTag.style.display = isMicro ? 'inline-block' : 'none';
    }
    if (lbLensBtn) {
      lbLensBtn.style.display = hideIdentity ? 'none' : 'inline-flex';
      lbLensBtn.textContent = isMicro ? t('viewHand') : t('viewMicro');
      lbLensBtn.classList.toggle('active', isMicro);
    }
    const lbRotBar = document.getElementById('lbRotatorBar');
    const lbRotSlider = document.getElementById('lbStageSlider');
    const lbRotDeg = document.getElementById('lbStageDeg');
    const lbRotLbl = document.getElementById('lbStageLbl');
    const lbCrosshair = document.getElementById('lbCrosshair');
    if (lbImg) lbImg.style.filter = '';
    if (lbRotLbl) lbRotLbl.textContent = t('stageAngleLabel');
    if (lbRotBar) lbRotBar.style.display = isMicro ? 'flex' : 'none';
    if (lbCrosshair) lbCrosshair.style.display = isMicro ? 'block' : 'none';
    if (lbRotSlider) lbRotSlider.value = '45';
    if (lbRotDeg) lbRotDeg.textContent = '45°';
    resetLightboxZoom();
  }

  function openLightbox(opts) {
    if (!lbBackdrop || !opts || !opts.spec) return;
    lbLastFocus = document.activeElement;
    lbState = Object.assign({ rarity: 'N', seed: 0, ageMa: opts.spec.ageMa[0], isMicro: false, hideIdentity: false }, opts);
    renderLightboxContent();
    lbBackdrop.classList.add('open');
    lbBackdrop.setAttribute('aria-hidden', 'false');
    if (lbCloseBtn && lbCloseBtn.focus) lbCloseBtn.focus();
  }

  function closeLightbox() {
    if (!lbBackdrop || !lbBackdrop.classList.contains('open')) return;
    lbBackdrop.classList.remove('open');
    lbBackdrop.setAttribute('aria-hidden', 'true');
    lbPointers.clear();
    lbState = null;
    if (lbLastFocus && lbLastFocus.isConnected && lbLastFocus.focus) lbLastFocus.focus();
    lbLastFocus = null;
  }

  if (lbBackdrop && lbStage) {
    lbCloseBtn.addEventListener('click', closeLightbox);
    lbBackdrop.addEventListener('click', (e) => {
      if (e.target === lbBackdrop) closeLightbox();
    });
    lbZoomBtn.addEventListener('click', () => {
      if (lbScale > 1.05) {
        resetLightboxZoom();
      } else {
        lbScale = 2.2; lbTx = 0; lbTy = 0;
        applyLightboxTransform();
      }
    });
    lbLensBtn.addEventListener('click', () => {
      if (!lbState || lbState.hideIdentity) return;
      lbState.isMicro = !lbState.isMicro;
      if (lbState.isMicro) {
        state.microViews = (state.microViews || 0) + 1;
        checkTrophies();
      }
      playTone(lbState.isMicro ? 784 : 523.25, 0.08, 'triangle', 0.06);
      renderLightboxContent();
    });

    // Mouse Wheel Zoom (Desktop)
    lbStage.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 1.18 : 0.85;
      lbScale = Math.max(1, Math.min(3.5, lbScale * delta));
      if (lbScale <= 1.02) { lbScale = 1; lbTx = 0; lbTy = 0; }
      applyLightboxTransform();
    }, { passive: false });

    // Pointer Drag-to-Pan + Two-Finger Pinch-to-Zoom + Tap-to-Zoom (Desktop & Mobile)
    lbStage.addEventListener('pointerdown', (e) => {
      lbPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (lbStage.setPointerCapture) {
        try { lbStage.setPointerCapture(e.pointerId); } catch (err) {}
      }
      lbMovedDuringPointer = false;
      if (lbPointers.size === 1) {
        lbDragStartX = e.clientX;
        lbDragStartY = e.clientY;
        lbDragBaseTx = lbTx;
        lbDragBaseTy = lbTy;
        if (lbScale > 1.02) lbStage.classList.add('is-dragging');
      } else if (lbPointers.size === 2) {
        const pts = [...lbPointers.values()];
        lbPinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
        lbPinchStartScale = lbScale;
        lbStage.classList.add('is-dragging');
      }
    });

    lbStage.addEventListener('pointermove', (e) => {
      if (!lbPointers.has(e.pointerId)) return;
      lbPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (lbPointers.size === 2) {
        lbMovedDuringPointer = true;
        const pts = [...lbPointers.values()];
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        lbScale = Math.max(1, Math.min(3.5, lbPinchStartScale * (dist / lbPinchStartDist)));
        if (lbScale <= 1.02) { lbScale = 1; lbTx = 0; lbTy = 0; }
        applyLightboxTransform();
      } else if (lbPointers.size === 1 && lbScale > 1.02) {
        const dx = e.clientX - lbDragStartX;
        const dy = e.clientY - lbDragStartY;
        if (Math.hypot(dx, dy) > 6) lbMovedDuringPointer = true;
        lbTx = lbDragBaseTx + dx;
        lbTy = lbDragBaseTy + dy;
        applyLightboxTransform();
      }
    });

    function onLbPointerEnd(e) {
      const wasSingle = lbPointers.size === 1;
      lbPointers.delete(e.pointerId);
      if (lbPointers.size < 2) lbStage.classList.remove('is-dragging');
      if (wasSingle && !lbMovedDuringPointer && e.type === 'pointerup') {
        if (lbScale > 1.05) {
          resetLightboxZoom();
        } else {
          lbScale = 2.2; lbTx = 0; lbTy = 0;
          applyLightboxTransform();
        }
      }
    }
    lbStage.addEventListener('pointerup', onLbPointerEnd);
    lbStage.addEventListener('pointercancel', onLbPointerEnd);

    const lbRotSlider = document.getElementById('lbStageSlider');
    if (lbRotSlider) {
      lbRotSlider.addEventListener('input', () => {
        if (!lbState || !OPTICS || !lbImg) return;
        const deg = Number(lbRotSlider.value) || 0;
        const fx = OPTICS.computeStageOpticalFilter(lbState.spec, deg);
        lbImg.style.filter = fx.filter;
        const lbDeg = document.getElementById('lbStageDeg');
        if (lbDeg) lbDeg.textContent = `${deg}° ${fx.note}`;
      });
    }
  }

  function renderAll() {
    renderHeaderAndStatus();
    if (activeTab === 'home') renderHome();
    else if (activeTab === 'map') renderWorldMap();
    else if (activeTab === 'collection') renderCollection();
    else if (activeTab === 'trophies') renderTrophies();
    else if (activeTab === 'market') renderMarket();
  }

  // ---------- Persistent Delegated Event Listeners + Keyboard A11y ----------
  const packArena = document.getElementById('packArena');
  setupCardTilt(packArena);
  packArena.addEventListener('click', (e) => {
    if (handleDelegatedCardAction(e, false)) return;
    const hBtn = e.target.closest('[data-home-act]');
    if (!hBtn) return;
    const act = hBtn.getAttribute('data-home-act');
    const pid = hBtn.getAttribute('data-pack');
    if (act === 'open-one') startOpenPack(pid, 1);
    else if (act === 'open-ten') startOpenPack(pid, 10);
    else if (act === 'open-rem') startOpenPack(pid, state.packs[pid] || 1);
    else if (act === 'open-multi-spec') startOpenPack(pid, Number(hBtn.getAttribute('data-count')) || 2);
    else if (act === 'again') {
      const pDef = DATA.PACKS[pid];
      startOpenPack(pid, pDef && pDef.count === 1 ? 10 : 1);
    } else if (act === 'inspect-tile') {
      const idx = Number(hBtn.getAttribute('data-idx'));
      if (packSession && packSession.cards[idx]) openCardModal(packSession.cards[idx]);
    } else if (act === 'buy-one-rip') {
      buyShopItem('basic', true, false);
    } else if (act === 'buy-ten-rip') {
      buyShopItem('basic10', true, false);
    } else if (act === 'recycle-dupes') {
      recycleDuplicatesAction();
    } else if (act === 'done') {
      packSession = null; renderHome();
    } else if (act === 'go-market') {
      packSession = null; marketMode = 'shop'; switchTab('market');
    } else if (act === 'back-map') {
      packSession = null; switchTab('map');
    }
  });

  document.getElementById('packsTray').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-select-pack]');
    if (!btn) return;
    state.selectedPack = btn.getAttribute('data-select-pack');
    packSession = null;
    scheduleSave();
    playTone(520, 0.05, 'sine', 0.04);
    renderHome();
  });

  // World Map Delegation (P1 #4: Opens Best Authentic Card via m.bestBySpec!)
  document.getElementById('mapRegimeFilter').addEventListener('click', (e) => {
    const b = e.target.closest('[data-regime]');
    if (!b) return;
    mapRegime = b.getAttribute('data-regime');
    renderWorldMap();
  });

  document.getElementById('mapCanvasWrap').addEventListener('click', (e) => {
    const pin = e.target.closest('[data-prov-pin]');
    if (!pin) return;
    selectedProvId = pin.getAttribute('data-prov-pin');
    document.querySelectorAll('.map-pin.active').forEach(el => el.classList.remove('active'));
    pin.classList.add('active');
    playTone(620, 0.05, 'sine', 0.04);
    renderMapInspector();
  });

  document.getElementById('mapInspector').addEventListener('click', (e) => {
    const expBtn = e.target.closest('[data-expedition]');
    if (expBtn) {
      startOpenPack('prov_' + expBtn.getAttribute('data-expedition'), 1, null, true);
      return;
    }
    const spCard = e.target.closest('[data-insp-spec]');
    if (spCard) {
      const spId = spCard.getAttribute('data-insp-spec');
      if (!spId) return;
      const bestOwned = getMetrics().bestBySpec[spId];
      if (bestOwned) openCardModal(bestOwned);
      else if (studyMode) openStudyCardModal(DATA.getSpecimenById(spId));
    }
  });

  // Collection Delegation
  document.getElementById('colRecycleWrap').addEventListener('click', (e) => {
    if (e.target.closest('[data-col-recycle]')) recycleDuplicatesAction();
  });

  document.getElementById('colModeGroup').addEventListener('click', (e) => {
    const b = e.target.closest('[data-col-mode]');
    if (!b) return;
    colMode = b.getAttribute('data-col-mode');
    renderCollection();
  });

  document.getElementById('colFilterBar').addEventListener('click', (e) => {
    const fav = e.target.closest('[data-fav]');
    if (fav) { colFavOnly = fav.getAttribute('data-fav') === '1'; colPage = 1; renderCollection(); return; }
    const cat = e.target.closest('[data-cat]');
    if (cat) { colCat = cat.getAttribute('data-cat'); colPage = 1; renderCollection(); return; }
    const rar = e.target.closest('[data-rar]');
    if (rar) { colRarity = rar.getAttribute('data-rar'); colPage = 1; renderCollection(); }
  });

  document.getElementById('colSortSelect').addEventListener('change', (e) => {
    colSort = e.target.value; colPage = 1; renderCollection();
  });

  document.getElementById('collectionGrid').addEventListener('click', (e) => {
    const openEl = e.target.closest('[data-open-uid]');
    if (openEl) {
      const card = cardByUid.get(openEl.getAttribute('data-open-uid'));
      if (card) openCardModal(card);
      return;
    }
    const studyEl = e.target.closest('[data-study-spec]');
    if (studyEl) {
      const sp = DATA.getSpecimenById(studyEl.getAttribute('data-study-spec'));
      if (sp) openStudyCardModal(sp);
      return;
    }
    const lockedEl = e.target.closest('[data-jump-locked]');
    if (lockedEl) {
      selectedProvId = lockedEl.getAttribute('data-jump-locked');
      switchTab('map');
    }
  });

  // Study Tools Delegation (Search, Optical Mode Filter, Study Mode Toggle, Confusable Pairs)
  const colSearchInput = document.getElementById('colSearchInput');
  if (colSearchInput) {
    colSearchInput.addEventListener('input', (e) => {
      colSearch = e.target.value || '';
      colPage = 1;
      renderCollection();
    });
  }
  const colOptFilterGroup = document.getElementById('colOptFilterGroup');
  if (colOptFilterGroup) {
    colOptFilterGroup.addEventListener('click', (e) => {
      const b = e.target.closest('[data-opt-mode]');
      if (!b) return;
      colOptFilter = b.getAttribute('data-opt-mode');
      colPage = 1;
      renderCollection();
    });
  }
  const studyModeBtn = document.getElementById('studyModeBtn');
  if (studyModeBtn) {
    studyModeBtn.addEventListener('click', () => {
      studyMode = !studyMode;
      playTone(studyMode ? 659.25 : 440, 0.08, 'sine', 0.05);
      renderAll();
    });
  }
  const comparePairsBtn = document.getElementById('comparePairsBtn');
  if (comparePairsBtn) {
    comparePairsBtn.addEventListener('click', () => openConfusablePairsModal(activeCompareIdx));
  }

  // Live Polarizing Stage Rotation Listener across Home & Modal Cards
  document.addEventListener('input', (e) => {
    const slider = e.target && e.target.closest ? e.target.closest('[data-stage-spec]') : null;
    if (!slider || !OPTICS) return;
    const spec = DATA.getSpecimenById(slider.getAttribute('data-stage-spec'));
    const cardEl = slider.closest('.specimen-card');
    if (!spec || !cardEl) return;
    const deg = Number(slider.value) || 0;
    const fx = OPTICS.computeStageOpticalFilter(spec, deg);
    const img = cardEl.querySelector('.card-art-img');
    if (img) img.style.filter = fx.filter;
    const degLbl = slider.parentElement ? slider.parentElement.querySelector('.stage-deg') : null;
    if (degLbl) degLbl.textContent = `${deg}° ${fx.note}`;
  });

  document.getElementById('colPagerBar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-page]');
    if (!b) return;
    colPage = Math.max(1, colPage + Number(b.getAttribute('data-page')));
    renderCollection();
  });

  // Market, Lab & Economy Delegation
  document.getElementById('marketModeGroup').addEventListener('click', (e) => {
    const b = e.target.closest('[data-mkt-mode]');
    if (!b) return;
    marketMode = b.getAttribute('data-mkt-mode');
    renderMarket();
  });

  document.getElementById('economyBar').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-econ]');
    if (!btn) return;
    const act = btn.getAttribute('data-econ');
    if (act === 'stipend') claimStipendAction();
    else if (act === 'recycle') recycleDuplicatesAction();
  });

  document.getElementById('marketContent').addEventListener('click', (e) => {
    const labFilter = e.target.closest('[data-lab-filter]');
    if (labFilter) {
      labMissingOnly = labFilter.getAttribute('data-lab-filter') === 'missing';
      renderMarket();
      return;
    }

    const craftBtn = e.target.closest('[data-craft-spec]');
    if (craftBtn) {
      craftSpeciesAction(craftBtn.getAttribute('data-craft-spec'));
      return;
    }

    const buyBtn = e.target.closest('[data-buy-item]');
    if (buyBtn) {
      const itemKey = buyBtn.getAttribute('data-buy-item');
      const isFlash = buyBtn.getAttribute('data-flash') === '1';
      const ripNow = buyBtn.getAttribute('data-rip') === '1';
      buyShopItem(itemKey, ripNow, isFlash);
      return;
    }

    const btn = e.target.closest('[data-mkt]');
    if (!btn) return;
    const key = btn.getAttribute('data-mkt');
    const now = Date.now();
    const basic = DATA.PACKS.basic, gold = DATA.PACKS.golden;

    if (key === 'basic_3') {
      if (now < (state.nextFreeBasicAt || 0)) return;
      state.packs.basic = (state.packs.basic || 0) + 3;
      state.nextFreeBasicAt = now + DATA.FREE_BASIC_COOLDOWN_SEC * 1000;
      state.marketClaims += 1;
      showToast(t('toastClaimed', { name: (state.lang === 'zh' ? basic.nameZh : basic.nameEn) + ' ×3' }), 'green');
    } else if (key === 'lv5') {
      if (state.level < 5 || state.milestoneClaimed.lv5) return;
      state.packs.golden = (state.packs.golden || 0) + 1;
      addCoins(600);
      state.milestoneClaimed.lv5 = true;
      state.marketClaims += 1;
      showToast(t('toastClaimed', { name: `${state.lang === 'zh' ? gold.nameZh : gold.nameEn} + ${fmtPrice(600)}` }), 'gold');
    } else if (key === 'lv10') {
      if (state.level < 10 || state.milestoneClaimed.lv10) return;
      state.packs.golden = (state.packs.golden || 0) + 2;
      addCoins(1500);
      state.milestoneClaimed.lv10 = true;
      state.marketClaims += 1;
      showToast(t('toastClaimed', { name: `${state.lang === 'zh' ? gold.nameZh : gold.nameEn} ×2 + ${fmtPrice(1500)}` }), 'gold');
    } else if (key === 'lv15') {
      if (state.level < 15 || state.milestoneClaimed.lv15) return;
      state.packs.golden = (state.packs.golden || 0) + 2;
      state.beacons = (state.beacons || 0) + 2;
      addCoins(2500);
      state.milestoneClaimed.lv15 = true;
      state.marketClaims += 1;
      showToast(t('toastClaimed', { name: `${state.lang === 'zh' ? gold.nameZh : gold.nameEn} ×2 + 🧭×2 + ${fmtPrice(2500)}` }), 'gold');
    } else if (key.startsWith('rot_')) {
      if (now < (state.nextFreeRotAt || 0)) return;
      const pid = key.slice(4);
      const p = DATA.PACKS[pid];
      if (!p) return;
      state.packs[pid] = (state.packs[pid] || 0) + 1;
      state.selectedPack = pid;
      state.nextFreeRotAt = now + DATA.FREE_ROT_COOLDOWN_SEC * 1000;
      state.marketClaims += 1;
      showToast(t('toastClaimed', { name: state.lang === 'zh' ? p.nameZh : p.nameEn }), 'green');
    }
    playTone(698.46, 0.12, 'triangle', 0.07);
    checkTrophies();
    scheduleSave();
    renderAll();
  });

  // Modal Delegation + Focus Trap + Keyboard Support
  const modalBox = document.getElementById('modalBox');
  const modalBackdrop = document.getElementById('modalBackdrop');
  setupCardTilt(modalBox);
  modalBox.addEventListener('click', (e) => {
    if (e.target.closest('[data-close-modal]')) { closeModal(); return; }
    handleDelegatedCardAction(e, true);
  });

  modalBackdrop.addEventListener('click', (e) => {
    if (e.target.id === 'modalBackdrop') closeModal();
  });

  document.addEventListener('keydown', (e) => {
    const isLightboxOpen = !!(lbBackdrop && lbBackdrop.classList.contains('open'));
    if (e.key === 'Escape' && isLightboxOpen) {
      e.preventDefault();
      closeLightbox();
      return;
    }
    const isModalOpen = modalBackdrop.classList.contains('open');
    if (e.key === 'Escape' && isModalOpen) {
      e.preventDefault();
      closeModal();
      return;
    }

    // Modal Tab Focus Trap
    if (e.key === 'Tab' && isModalOpen) {
      const focusables = getFocusableElements(modalBox);
      if (!focusables.length) {
        e.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
      return;
    }

    // Enter / Space activation for non-button [role="button"] cards & tiles
    if (e.key === 'Enter' || e.key === ' ') {
      const target = e.target;
      if (target && target.tagName !== 'BUTTON' && target.tagName !== 'INPUT' && target.tagName !== 'SELECT' && target.getAttribute('role') === 'button') {
        e.preventDefault();
        target.click();
      }
    }
  });

  // Header, Mobile Bottom Nav & Footer Controls
  document.querySelectorAll('.nav-tab, .mob-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
  });
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      state.theme = state.theme === 'light' ? 'dark' : 'light';
      applyTheme();
      scheduleSave();
      renderHeaderAndStatus();
      playTone(state.theme === 'dark' ? 493.88 : 659.25, 0.07, 'sine', 0.04);
    });
  }
  document.getElementById('langToggleBtn').addEventListener('click', () => {
    state.lang = state.lang === 'zh' ? 'en' : 'zh';
    document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
    scheduleSave();
    renderAll();
  });
  document.getElementById('soundToggleBtn').addEventListener('click', () => {
    state.sound = !state.sound;
    scheduleSave();
    renderHeaderAndStatus();
    if (state.sound) playTone(587.33, 0.08, 'sine', 0.05);
  });
  document.getElementById('walletBtn').addEventListener('click', () => {
    marketMode = 'shop';
    switchTab('market');
  });
  document.getElementById('shardBtn').addEventListener('click', () => {
    marketMode = 'lab';
    switchTab('market');
  });
  document.getElementById('quizBtn').addEventListener('click', openMicroQuizModal);
  document.getElementById('beaconBtn').addEventListener('click', () => switchTab('map'));
  document.getElementById('dropRatesBtn').addEventListener('click', openDropRatesModal);
  document.getElementById('chestBtn').addEventListener('click', openChestAction);
  document.getElementById('quickMapBtn').addEventListener('click', () => switchTab('map'));
  document.getElementById('quickMarketBtn').addEventListener('click', () => switchTab('market'));
  document.getElementById('giftBtn').addEventListener('click', openGiftModal);
  document.getElementById('aboutBtn').addEventListener('click', openAboutModal);

  let lastCycleSeen = getCycleInfo().cycleId;
  let lastFreeDotState = hasAnyFreeReady();
  setInterval(() => {
    const cyc = getCycleInfo();
    const now = Date.now();
    const dotNow = hasAnyFreeReady();

    if (cyc.cycleId !== lastCycleSeen || dotNow !== lastFreeDotState) {
      lastCycleSeen = cyc.cycleId;
      lastFreeDotState = dotNow;
      renderHeaderAndStatus();
      if (activeTab === 'market') renderMarket();
      return;
    }

    if (activeTab === 'market') {
      const el = document.getElementById('marketTimer');
      if (el) el.textContent = t('refreshIn', { time: fmtMMSS(cyc.secLeft) });

      const stipBtn = document.getElementById('stipendClaimBtn');
      if (stipBtn) {
        const sSec = Math.max(0, Math.ceil(((state.nextStipendAt || 0) - now) / 1000));
        if (sSec <= 0 && stipBtn.disabled) renderEconomyBar();
        else if (sSec > 0) stipBtn.textContent = t('stipendWaitBtn', { time: fmtMMSS(sSec) });
      }

      if (marketMode === 'free') {
        const fb = document.getElementById('freeBasicBtn');
        if (fb) {
          const bSec = Math.max(0, Math.ceil(((state.nextFreeBasicAt || 0) - now) / 1000));
          if (bSec <= 0 && fb.disabled) renderMarket();
          else if (bSec > 0) fb.textContent = t('cooldownWait', { time: fmtMMSS(bSec) });
        }
        const rSec = Math.max(0, Math.ceil(((state.nextFreeRotAt || 0) - now) / 1000));
        for (let i = 0; i < 2; i++) {
          const rb = document.getElementById('freeRotBtn_' + i);
          if (rb) {
            if (rSec <= 0 && rb.disabled) { renderMarket(); break; }
            else if (rSec > 0) rb.textContent = t('cooldownWait', { time: fmtMMSS(rSec) });
          }
        }
      }
    }
  }, 1000);

  renderAll();
})();
