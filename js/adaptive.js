/*
 * AUTO difficulty: a per-skill ability estimate that tries to measure genuine understanding.
 *
 * For every answer we store: correct?, time relative to the expected time, and whether it was
 * unusually quick (a possible guess). Every few answers we look at a rolling window and:
 *   - step UP gradually only after consistent accuracy at a reliable speed, with no sign of guessing
 *   - HOLD when performance is mixed, when answers are accurate but still slow, or when fast
 *     answers come with patchy accuracy (rushing / guessing)
 *   - step DOWN slightly only after a sustained struggle (never because of one wrong answer)
 * Each skill (e.g. "add2d_c", "mul_tab") has its own level, saved between sessions.
 */
(function () {
  'use strict';

  const START_LEVEL = 2.5;
  const MIN = 1, MAX = 10;
  const WINDOW = 10;        // rolling history used for decisions
  const COOLDOWN = 5;       // answers required between level changes
  const MIN_HISTORY = 6;    // never judge from fewer answers than this

  const LABELS = [
    { max: 3, name: 'Developing', icon: '🌱', colour: '#69db7c' },
    { max: 5.5, name: 'Progressing', icon: '🚀', colour: '#4dabf7' },
    { max: 8, name: 'Confident', icon: '⭐', colour: '#ffd43b' },
    { max: 99, name: 'Advanced', icon: '🏆', colour: '#ff922b' }
  ];

  function store() { return window.Store.data.ability; }

  // New skills that build on ones the player may already know start from those levels (a little lower)
  const SEED_FROM = { add3d: ['add2d_nc', 'add2d_c'], sub3d: ['sub2d_nb', 'sub2d_b'] };

  function get(skill) {
    const all = store();
    if (!all[skill]) {
      const known = (SEED_FROM[skill] || []).map((k) => all[k]).filter((r) => r && r.n > 0);
      const start = known.length
        ? Math.max(MIN, Math.round((known.reduce((sum, r) => sum + r.level, 0) / known.length - 1) * 100) / 100)
        : START_LEVEL;
      all[skill] = { level: start, hist: [], since: 0, n: 0, peak: start };
    }
    return all[skill];
  }

  function median(arr) {
    if (!arr.length) return 1;
    const s = arr.slice().sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  /** Returns true when an answer time is suspiciously quick for the question. */
  function isRushed(timeMs, expectedMs) {
    return timeMs < Math.max(800, expectedMs * 0.3);
  }

  function evaluate(rec) {
    const w = rec.hist.slice(-WINDOW);
    const last6 = rec.hist.slice(-6);
    const acc = w.filter((h) => h.c).length / w.length;
    const acc6 = last6.filter((h) => h.c).length / last6.length;
    const correctRatios = w.filter((h) => h.c).map((h) => h.r);
    const medR = median(correctRatios);

    const rushed = w.filter((h) => h.q);
    const rushRate = rushed.length / w.length;
    const rushAcc = rushed.length ? rushed.filter((h) => h.c).length / rushed.length : 1;
    const guessing = rushRate >= 0.3 && rushAcc < 0.75;

    // consistency: no more than one wrong answer in the most recent run
    const consistent = last6.filter((h) => !h.c).length <= 1;

    if (acc >= 0.8 && acc6 >= 0.83 && consistent && !guessing) {
      if (medR <= 1.0) return acc >= 0.95 ? 0.7 : 0.5;  // accurate and quick → step up
      if (medR <= 1.5) return 0.3;                       // accurate, reasonable speed → small step
      if (medR <= 2.2) return 0.15;                      // accurate but slower → very gentle step
      return 0;                                         // accurate but very slow → consolidate first
    }
    if (acc <= 0.5 && acc6 <= 0.5) return -0.5;          // sustained struggle
    if (acc <= 0.6 && acc6 <= 0.67) return -0.3;         // ongoing difficulty
    return 0;                                           // mixed → hold steady
  }

  const Adaptive = {
    START_LEVEL,

    level(skill) { return get(skill).level; },

    /**
     * Record an answer for a skill. Only AUTO races change the level, but every answer is
     * recorded so the estimate stays informed.
     * Returns { delta, level }.
     */
    record(skill, correct, timeMs, expectedMs, applyChanges) {
      const rec = get(skill);
      rec.hist.push({
        c: correct,
        r: Math.round((timeMs / expectedMs) * 100) / 100,
        q: isRushed(timeMs, expectedMs)
      });
      if (rec.hist.length > 20) rec.hist.splice(0, rec.hist.length - 20);
      rec.n += 1;
      rec.since += 1;
      if (!applyChanges || rec.since < COOLDOWN || rec.hist.length < MIN_HISTORY) return { delta: 0, level: rec.level };

      const delta = evaluate(rec);
      if (delta !== 0) {
        const before = rec.level;
        rec.level = Math.max(MIN, Math.min(MAX, Math.round((rec.level + delta) * 100) / 100));
        rec.peak = Math.max(rec.peak || 0, rec.level);
        rec.since = 0;
        // keep a little history so the next decision is not made on old-level answers alone
        rec.hist = rec.hist.slice(-4);
        return { delta: rec.level - before, level: rec.level };
      }
      return { delta: 0, level: rec.level };
    },

    isRushed,

    label(level) { return LABELS.find((l) => level < l.max) || LABELS[LABELS.length - 1]; },

    /** Level for a (possibly mixed) skill: average of its pool. */
    levelForSub(subId) {
      const s = window.Questions.SUB_INDEX[subId];
      if (s && s.pool) return s.pool.reduce((sum, k) => sum + get(k).level, 0) / s.pool.length;
      return get(subId).level;
    },

    tried(skill) { const r = store()[skill]; return !!(r && r.n > 0); },

    /** 0–1 progress within the whole scale, for progress bars. */
    progress(level) { return (level - MIN) / (MAX - MIN); }
  };

  window.Adaptive = Adaptive;
})();
