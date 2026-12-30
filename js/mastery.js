/*
 * Mastery: spotting when a player has reached their best on a skill.
 *
 * A skill (at one difficulty) counts as mastered only when it is consistent: the player's
 * last 8 races on it, spread over at least 3 different days, all have very high accuracy
 * AND their answer times have levelled off close to their own personal best. One great
 * race, or a few in one sitting, is never enough. Their own best is used (not a fixed number) so typing on an iPad,
 * reaction time and so on are already built in.
 *
 * Mastered races give fewer stars, to nudge players towards something new, except for a
 * review race: one played after a few days away from that skill gets full stars again.
 */
(function () {
  'use strict';

  const GAMES = 8;           // look at this many recent races on the skill
  const MIN_DAYS = 3;        // and they must be spread over at least this many different days
  const MIN_ACC = 0.95;      // every one of them at least this accurate
  const AVG_ACC = 0.97;      // and "mostly 100%" overall
  const NEAR_BEST = 1.15;    // typical time within 15% of their best time
  const EACH_NEAR = 1.3;     // and no race more than 30% slower than their best
  const AUTO_LEVEL = 8.5;    // AUTO must also be near the top level (questions stop getting harder)
  const REVIEW_DAYS = 3;     // away this long → full stars again
  const STAR_SHARE = 0.6;    // mastered races give 60% of the race stars (e.g. 250 → 150)

  const median = (xs) => {
    const s = xs.slice().sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };

  /** Past races (newest first) on this skill and difficulty, ignoring practice and tiny races. */
  function racesOn(d, sub, difficulty) {
    return (d.history || [])
      .filter((h) => h.sub === sub && h.difficulty === difficulty && h.mode !== 'practice' && h.attempted >= 5 && h.avgTime > 0)
      .reverse();
  }

  /**
   * Is this skill mastered, based on the races already played?
   * Returns { mastered, review, best, typical, lastAt }.
   */
  function status(d, sub, difficulty) {
    const races = racesOn(d, sub, difficulty);
    const out = { mastered: false, review: false, best: null, typical: null, lastAt: races.length ? races[0].at : null };
    if (races.length < GAMES) return out;
    const recent = races.slice(0, GAMES);
    const good = races.filter((h) => h.acc >= 0.9);
    if (!good.length) return out;
    out.best = Math.min(...good.map((h) => h.avgTime));
    out.typical = median(recent.map((h) => h.avgTime));
    const days = new Set(recent.map((h) => h.day || new Date(h.at).toDateString())).size;
    if (days < MIN_DAYS) return out;
    const accOk = recent.every((h) => h.acc >= MIN_ACC) && recent.reduce((s, h) => s + h.acc, 0) / recent.length >= AVG_ACC;
    const timeOk = out.typical <= out.best * NEAR_BEST && recent.every((h) => h.avgTime <= out.best * EACH_NEAR);
    const levelOk = difficulty !== 'auto' || !window.Adaptive || window.Adaptive.levelForSub(sub) >= AUTO_LEVEL;
    out.mastered = accOk && timeOk && levelOk;
    out.review = out.mastered && out.lastAt != null && (Date.now() - out.lastAt) >= REVIEW_DAYS * 86400000;
    return out;
  }

  window.Mastery = { status, STAR_SHARE, REVIEW_DAYS };
})();
