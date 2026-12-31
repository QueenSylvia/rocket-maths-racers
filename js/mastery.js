/*
 * Mastery: spotting when a player has reached their best on a skill.
 *
 * Mastery is judged by LEVEL (1–10, the same scale AUTO uses; Easy = 2.5, Medium = 5,
 * Hard = 8). Races are grouped into whole-number level bands. A band is mastered only when
 * it is consistent: the player's last 8 races in that band, spread over at least 3 different
 * days, all have very high accuracy AND their answer times have levelled off close to their
 * own personal best in that band. One great race, or a few in one sitting, is never enough.
 * Their own best is used (not a fixed number) so typing on an iPad, reaction time and so on
 * are already built in.
 *
 * A race counts as mastered when the level it will be played at (AUTO's current level for
 * that skill, or the fixed Easy/Medium/Hard level) is at or below a band they have mastered.
 * So mastering level 7 on AUTO also covers Medium (level 5), but if AUTO moves them up to a
 * new level they haven't mastered yet, they get full stars again.
 *
 * Mastered races give fewer stars, to nudge players towards something new, except for a
 * review race: one played after a few days away from that skill gets full stars again.
 */
(function () {
  'use strict';

  const GAMES = 8;           // look at this many recent races in a level band
  const MIN_DAYS = 3;        // and they must be spread over at least this many different days
  const MIN_ACC = 0.95;      // every one of them at least this accurate
  const AVG_ACC = 0.97;      // and "mostly 100%" overall
  const NEAR_BEST = 1.15;    // typical time within 15% of their best time
  const EACH_NEAR = 1.3;     // and no race more than 30% slower than their best
  const REVIEW_DAYS = 3;     // away this long → full stars again
  // Each mastered race in a row on a skill gives a smaller share of the race stars:
  // 70%, then 60%, 50%, 40%, and 30% from then on, but never fewer than MIN_STARS.
  // e.g. a 250-star race gives 175, 150, 125, 100, then 75. A review race (3+ days away) gives
  // full stars and starts the count again.
  const SHARES = [0.7, 0.6, 0.5, 0.4, 0.3];
  const MIN_STARS = 75;
  const STAR_SHARE = SHARES[0];

  /** Stars kept from a race worth `points`, after `repeats` mastered races already played. */
  function keptStars(points, repeats) {
    const share = SHARES[Math.min(repeats, SHARES.length - 1)];
    return Math.min(points, Math.max(MIN_STARS, Math.round(points * share)));
  }

  const median = (xs) => {
    const s = xs.slice().sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };
  const band = (level) => Math.round(level);

  /** The level a race will be played at: AUTO's current level, or the fixed difficulty's level. */
  function playLevel(sub, difficulty) {
    if (difficulty === 'auto') return window.Adaptive ? window.Adaptive.levelForSub(sub) : 5;
    return window.Questions.FIXED_LEVEL[difficulty] || 5;
  }

  /** The average level a finished race's questions were asked at. */
  function raceLevel(r) {
    const lv = (r.log || []).map((l) => l.level).filter((x) => typeof x === 'number');
    if (lv.length) return Math.round((lv.reduce((s, x) => s + x, 0) / lv.length) * 100) / 100;
    return r.cfg.difficulty === 'auto' ? null : (window.Questions.FIXED_LEVEL[r.cfg.difficulty] || null);
  }

  /** Level of a saved race; older saves without one use their fixed difficulty's level. */
  function levelOf(h) {
    if (typeof h.level === 'number') return h.level;
    return h.difficulty === 'auto' ? null : (window.Questions.FIXED_LEVEL[h.difficulty] || null);
  }

  /** Is one level band mastered? `races` are newest first and all in that band. */
  function bandMastered(races) {
    if (races.length < GAMES) return null;
    // The latest 8 races, reaching further back if needed until they cover 3 different days
    // (so playing lots in one day doesn't stop a skill counting as mastered)
    const dayOf = (h) => h.day || new Date(h.at).toDateString();
    const recent = [];
    const days = new Set();
    for (const h of races) {
      recent.push(h);
      days.add(dayOf(h));
      if (recent.length >= GAMES && days.size >= MIN_DAYS) break;
    }
    if (recent.length < GAMES || days.size < MIN_DAYS) return null;
    const good = races.filter((h) => h.acc >= 0.9);
    if (!good.length) return null;
    const best = Math.min(...good.map((h) => h.avgTime));
    const typical = median(recent.map((h) => h.avgTime));
    const accOk = recent.every((h) => h.acc >= MIN_ACC) && recent.reduce((s, h) => s + h.acc, 0) / recent.length >= AVG_ACC;
    const timeOk = typical <= best * NEAR_BEST && recent.every((h) => h.avgTime <= best * EACH_NEAR);
    return accOk && timeOk ? { best, typical } : null;
  }

  /**
   * Would a race on this skill and difficulty count as mastered, based on races already played?
   * Returns { mastered, review, level, masteredLevel, best, typical, lastAt }.
   */
  function status(d, sub, difficulty) {
    const level = playLevel(sub, difficulty);
    const out = { mastered: false, review: false, level, masteredLevel: null, best: null, typical: null, lastAt: null, repeats: 0, share: 1 };
    const races = (d.history || [])
      .filter((h) => h.sub === sub && h.mode !== 'practice' && h.attempted >= 5 && h.avgTime > 0 && levelOf(h) != null)
      .reverse();
    const bands = {};
    races.forEach((h) => { (bands[band(levelOf(h))] = bands[band(levelOf(h))] || []).push(h); });
    // The hardest mastered band at or above the level this race will be played at
    const target = band(level);
    const mastered = Object.keys(bands).map(Number).filter((b) => b >= target).sort((a, b) => b - a)
      .map((b) => ({ b, m: bandMastered(bands[b]) })).find((x) => x.m);
    if (!mastered) return out;
    out.mastered = true;
    out.masteredLevel = mastered.b;
    out.best = mastered.m.best;
    out.typical = mastered.m.typical;
    // Review: away from this skill (at this level or harder) for a few days
    const seen = races.filter((h) => band(levelOf(h)) >= target);
    out.lastAt = seen.length ? seen[0].at : null;
    out.review = out.lastAt != null && (Date.now() - out.lastAt) >= REVIEW_DAYS * 86400000;
    // How many mastered (reduced-star) races on this skill they've played lately, without a break
    if (!out.review) {
      const since = Date.now() - REVIEW_DAYS * 86400000;
      out.repeats = (d.history || []).filter((h) => h.sub === sub && h.mastered && h.at >= since).length;
      out.share = SHARES[Math.min(out.repeats, SHARES.length - 1)];
    }
    return out;
  }

  window.Mastery = { status, raceLevel, playLevel, keptStars, STAR_SHARE, SHARES, MIN_STARS, REVIEW_DAYS };
})();
