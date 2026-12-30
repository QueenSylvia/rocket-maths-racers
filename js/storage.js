/* Local save data: player profile, progress, settings. Everything lives in localStorage. */
(function () {
  'use strict';

  // Save format version. Bump it and add a step to MIGRATIONS whenever the shape of the save changes,
  // so existing players' progress is upgraded instead of lost.
  const SCHEMA = 2;
  const LEGACY_KEY = 'rocketMathsRacers.save.v1';        // single save used before accounts existed
  const userKey = (k) => 'rocketMathsRacers.user.' + k + '.v1';
  let KEY = null;        // current player's save key
  let ACCOUNT = null;    // current player's account key

  function pad(n) { return String(n).padStart(2, '0'); }

  /** Local calendar date as YYYY-MM-DD (uses the device's own time zone). */
  function todayStr(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  /** Whole days from date string a to date string b (b - a). */
  function dayDiff(a, b) {
    const [y1, m1, d1] = a.split('-').map(Number);
    const [y2, m2, d2] = b.split('-').map(Number);
    return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
  }

  function defaults() {
    return {
      version: SCHEMA,
      name: '',
      created: Date.now(),
      points: 0,          // spendable balance
      pointsEarned: 0,    // lifetime total
      rocket: { colour: 'red', decoration: [], driver: 'astronaut', trail: 'smoke' },  // decoration: list, one per layer
      unlocked: {
        colour: ['red', 'blue', 'lime'],
        decoration: ['none', 'stripes'],
        driver: ['astronaut', 'alien'],
        trail: ['smoke']
      },
      streak: { current: 0, longest: 0, lastDay: null, days: [], claimed: [] },
      totals: { races: 0, wins: 0, practice: 0, questions: 0, correct: 0, time: 0, bestPosition: null },
      catStats: {},   // per sub-skill: { attempted, correct, time }
      ability: {},    // AUTO estimates per sub-skill
      bests: {},      // personal bests per race configuration
      history: [],    // recent races & practice sessions
      wishlist: [],   // starred garage goals, as "slot:id"
      crystals: 0,        // 💠 Cosmic Crystals (from finishing all daily quests)
      crystalsEarned: 0,
      shields: 0,         // 🛡️ Streak Shields owned
      quests: null,       // today's daily quests { day, list, allDone }
      customDriver: null, // the "My Own Driver" in use: { img: small picture data URL } or { emoji }
      customDrivers: [],  // every driver the player has made
      customSlots: 1,     // how many they can keep (more cost 💠 crystals)
      pace: 1,        // player's typical answer time relative to expected time
      accEst: 0.8,    // running accuracy estimate (used to balance bots)
      settings: { sfxVol: 0.8, musicVol: 0.45, sfxOn: true, musicOn: true, animations: true, autoWorking: true },
      lastSetup: { group: 'addition', sub: 'add1d', difficulty: 'auto', mode: 'timed', setting: 60 }
    };
  }

  function mergeDefaults(target, def) {
    for (const k of Object.keys(def)) {
      if (target[k] === undefined || target[k] === null && def[k] !== null) {
        target[k] = def[k];
      } else if (def[k] && typeof def[k] === 'object' && !Array.isArray(def[k]) &&
                 target[k] && typeof target[k] === 'object' && !Array.isArray(target[k])) {
        mergeDefaults(target[k], def[k]);
      }
    }
    return target;
  }

  // Upgrade steps from older save versions. Never delete player progress in a migration.
  const MIGRATIONS = {
    1: (d) => { d.version = 2; return d; } // v1 → v2: accounts added; data shape unchanged
  };

  function migrate(d) {
    let v = Number(d.version) || 1;
    while (v < SCHEMA && MIGRATIONS[v]) { d = MIGRATIONS[v](d); v = Number(d.version) || v + 1; }
    return d;
  }

  /**
   * Make a save work with the current game: items removed in an update fall back to defaults
   * (unlocked items are never taken away), and new free items are unlocked automatically.
   */
  function sanitize(d) {
    const C = window.Catalog;
    if (!C) return d;
    const def = defaults();
    for (const slot of Object.keys(C.slots)) {
      if (!Array.isArray(d.unlocked[slot])) d.unlocked[slot] = def.unlocked[slot].slice();
      C.slots[slot].forEach((item) => {
        if (item.cost === 0 && !d.unlocked[slot].includes(item.id)) d.unlocked[slot].push(item.id);
      });
      if (slot === 'decoration') continue;
      if (!C.slots[slot].some((i) => i.id === d.rocket[slot])) d.rocket[slot] = def.rocket[slot];
    }
    // Decorations: older saves stored one id; now a list of owned, non-clashing decorations.
    let decos = [];
    C.decoList(d.rocket.decoration).forEach((id) => {
      if (C.decorations.some((i) => i.id === id) && d.unlocked.decoration.includes(id)) decos = C.addDeco(decos, id);
    });
    d.rocket.decoration = decos;
    for (const k of ['points', 'pointsEarned', 'pace', 'accEst', 'crystals', 'crystalsEarned', 'shields']) {
      if (typeof d[k] !== 'number' || !isFinite(d[k])) d[k] = def[k];
    }
    if (!Array.isArray(d.history)) d.history = [];
    // My Own Drivers: keep valid ones, and carry over a driver made before the collection existed
    const okDriver = (c) => c && typeof c === 'object' &&
      ((typeof c.img === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(c.img)) || (typeof c.emoji === 'string' && c.emoji.length <= 12));
    if (!Array.isArray(d.customDrivers)) d.customDrivers = [];
    d.customDrivers = d.customDrivers.filter(okDriver);
    if (okDriver(d.customDriver) && !d.customDrivers.some((c) => JSON.stringify(c) === JSON.stringify(d.customDriver))) d.customDrivers.unshift(d.customDriver);
    if (!okDriver(d.customDriver)) d.customDriver = d.customDrivers[0] || null;
    if (typeof d.customSlots !== 'number' || !isFinite(d.customSlots)) d.customSlots = 1;
    d.customSlots = Math.max(1, d.customDrivers.length, Math.min(d.customSlots, 8));
    // Starred goals: keep only items that still exist and are not unlocked yet
    if (!Array.isArray(d.wishlist)) d.wishlist = [];
    d.wishlist = d.wishlist.filter((w, i, arr) => {
      const [slot, id] = String(w).split(':');
      return C.slots[slot] && C.slots[slot].some((it) => it.id === id) && !d.unlocked[slot].includes(id) && arr.indexOf(w) === i;
    });
    if (!Array.isArray(d.streak.days)) d.streak.days = [];
    if (!Array.isArray(d.streak.claimed)) d.streak.claimed = [];
    return d;
  }

  function parse(raw) {
    if (!raw) return null;
    try {
      const d = JSON.parse(raw);
      return d && typeof d === 'object' && !Array.isArray(d) ? d : null;
    } catch (e) { return null; }
  }

  const Store = {
    data: defaults(),
    available: true,
    SCHEMA,

    /** Switch to a player's own save. */
    useAccount(accountKey) {
      ACCOUNT = accountKey;
      KEY = userKey(accountKey);
      return this.load();
    },

    account() { return ACCOUNT; },

    load() {
      let raw = null;
      try { raw = KEY ? localStorage.getItem(KEY) : null; } catch (e) { this.available = false; }
      let d = parse(raw);
      if (d) {
        // Keep a copy of the last save that loaded fine, taken before this version of the game
        // touches it. If an update ever went wrong, this copy can be restored.
        try { localStorage.setItem(KEY + '.bak', raw); } catch (e) { /* ignore */ }
      } else if (raw || KEY) {
        // Main save missing or damaged: fall back to the backup copy.
        try { d = parse(localStorage.getItem(KEY + '.bak')); } catch (e) { d = null; }
      }
      this.data = d ? sanitize(mergeDefaults(migrate(d), defaults())) : defaults();
      this.refreshStreak();
      return this.data;
    },

    save() {
      if (!KEY) return;
      try {
        localStorage.setItem(KEY, JSON.stringify(this.data));
        if (window.Accounts && ACCOUNT) window.Accounts.updateSummary(ACCOUNT, this.data);
      } catch (e) {
        this.available = false;
      }
    },

    reset() {
      const keepSettings = this.data.settings;
      const keepName = this.data.name;
      this.data = defaults();
      this.data.settings = keepSettings;
      this.data.name = keepName;
      this.save();
    },

    logout() { this.save(); KEY = null; ACCOUNT = null; this.data = defaults(); },

    sizeKB() {
      try { return ((localStorage.getItem(KEY) || '').length / 1024).toFixed(1); } catch (e) { return '0'; }
    },

    // ---- Progress from before accounts existed ----
    hasLegacy() {
      try {
        const d = parse(localStorage.getItem(LEGACY_KEY));
        return !!(d && ((d.totals && (d.totals.races || d.totals.practice)) || d.points));
      } catch (e) { return false; }
    },
    legacySummary() {
      try { const d = parse(localStorage.getItem(LEGACY_KEY)); return d ? { name: d.name, points: d.points, races: d.totals && d.totals.races } : null; } catch (e) { return null; }
    },
    /** Move the old single save into the current account (keeps a renamed copy, never deletes it). */
    claimLegacy() {
      try {
        const raw = localStorage.getItem(LEGACY_KEY);
        const d = parse(raw);
        if (!d) return false;
        this.data = sanitize(mergeDefaults(migrate(d), defaults()));
        this.save();
        localStorage.setItem(LEGACY_KEY + '.claimed', raw);
        localStorage.removeItem(LEGACY_KEY);
        return true;
      } catch (e) { return false; }
    },

    // ---- Backup file ----
    exportJSON() {
      return JSON.stringify({ app: 'rocket-maths-racers', schema: SCHEMA, exported: new Date().toISOString(), data: this.data }, null, 1);
    },
    importJSON(text) {
      const file = parse(text);
      const d = file && file.app === 'rocket-maths-racers' ? file.data : null;
      if (!d || typeof d !== 'object' || !d.totals) throw new Error('That file isn\'t a Rocket Maths Racers backup.');
      this.data = sanitize(mergeDefaults(migrate(d), defaults()));
      this.save();
      this.refreshStreak();
    },

    /**
     * If the player missed a day, the current streak drops to 0 (longest is kept),
     * unless they own enough 🛡️ Streak Shields to cover the missed days.
     */
    refreshStreak() {
      const s = this.data.streak;
      if (s.lastDay) {
        const diff = dayDiff(s.lastDay, todayStr());
        const missed = diff - 1;
        if (missed > 0 && s.current > 0 && (this.data.shields || 0) >= missed) {
          this.data.shields -= missed;
          const now = new Date();
          s.lastDay = todayStr(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
          this.data.shieldUsed = { day: todayStr(), count: missed };
          this.save();
        } else if (diff > 1) s.current = 0;
      }
    },

    playedToday() {
      return this.data.streak.lastDay === todayStr();
    },

    /**
     * Record a qualifying race for today's streak.
     * Returns { increased, current, newMilestones: [days...] }.
     */
    recordStreakDay() {
      const s = this.data.streak;
      const today = todayStr();
      if (!s.days.includes(today)) s.days.push(today);
      if (s.lastDay === today) return { increased: false, current: s.current, newMilestones: [] };

      if (s.lastDay && dayDiff(s.lastDay, today) === 1) s.current += 1;
      else if (s.lastDay && dayDiff(s.lastDay, today) < 0) s.current = Math.max(1, s.current); // clock moved backwards
      else s.current = 1;

      if (!s.lastDay || dayDiff(s.lastDay, today) >= 0) s.lastDay = today;
      s.longest = Math.max(s.longest, s.current);

      const newMilestones = [];
      for (const m of window.Catalog.milestones) {
        if (s.longest >= m.days && !s.claimed.includes(m.days)) {
          s.claimed.push(m.days);
          newMilestones.push(m.days);
        }
      }
      return { increased: true, current: s.current, newMilestones };
    }
  };

  Store.todayStr = todayStr;
  Store.dayDiff = dayDiff;
  window.Store = Store;
})();
