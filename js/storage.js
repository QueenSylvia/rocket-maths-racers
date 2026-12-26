/* Local save data: player profile, progress, settings. Everything lives in localStorage. */
(function () {
  'use strict';

  const KEY = 'rocketMathsRacers.save.v1';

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
      version: 1,
      name: '',
      created: Date.now(),
      points: 0,          // spendable balance
      pointsEarned: 0,    // lifetime total
      rocket: { colour: 'red', decoration: 'none', driver: 'astronaut', trail: 'smoke' },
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
      pace: 1,        // player's typical answer time relative to expected time
      accEst: 0.8,    // running accuracy estimate (used to balance bots)
      settings: { sfxVol: 0.8, musicVol: 0.45, sfxOn: true, musicOn: true, animations: true },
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

  const Store = {
    data: defaults(),
    available: true,

    load() {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          // Ability records hold arrays that should not be default-merged, so merge only top-level shapes.
          this.data = mergeDefaults(parsed, defaults());
        }
      } catch (e) {
        this.available = false;
        this.data = defaults();
      }
      this.refreshStreak();
      return this.data;
    },

    save() {
      try {
        localStorage.setItem(KEY, JSON.stringify(this.data));
      } catch (e) {
        this.available = false;
      }
    },

    reset() {
      const keepSettings = this.data.settings;
      try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
      this.data = defaults();
      this.data.settings = keepSettings;
      this.save();
    },

    sizeKB() {
      try { return ((localStorage.getItem(KEY) || '').length / 1024).toFixed(1); } catch (e) { return '0'; }
    },

    /** If the player missed a day, the current streak drops to 0 (longest is kept). */
    refreshStreak() {
      const s = this.data.streak;
      if (s.lastDay) {
        const diff = dayDiff(s.lastDay, todayStr());
        if (diff > 1) s.current = 0;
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
