/* Daily quests: three new quests every day (after midnight, device time).
 * Targets are personalised from the player's recent games so they are doable but a bit of a
 * stretch: e.g. the speed quest asks for a little faster than the player's usual speed.
 * After their first 10 games, players get one effort quest and two challenge quests, and
 * challenge quests only count in races at the player's own level (so winning on Easy when you
 * can handle Hard doesn't count).
 * Each finished quest gives points; finishing all three gives bonus points and a Cosmic Crystal 💠.
 */
(function () {
  const QUEST_POINTS = 75;
  const ALL_DONE_POINTS = 200;
  const ALL_DONE_CRYSTALS = 1;

  const D = () => window.Store.data;

  // Small seeded random so a day's quests are the same however often they are made.
  function rng(seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
    // Mix the bits well so similar seeds (one day apart) still give very different quests
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    return () => {
      h += 0x6d2b79f5;
      let t = h;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const median = (arr) => {
    if (!arr.length) return null;
    const s = arr.slice().sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const roundTo = (v, step) => Math.round(v / step) * step;

  /** What this player usually does, from their last 20 games. */
  function profile(d) {
    const recent = d.history.slice(-20);
    const races = recent.filter((h) => h.mode !== 'practice' && h.attempted >= 3);
    const times = recent.filter((h) => h.attempted >= 3 && h.avgTime > 0).map((h) => h.avgTime / 1000);
    return {
      games: d.history.length,
      avgTime: median(times) || 6,
      pace: clamp(d.pace || 1, 0.5, 2.5),
      acc: median(races.map((h) => h.acc)) || 0.8,
      correct: median(races.map((h) => h.correct)) || 8,
      points: median(races.map((h) => h.points)) || 60,
      combo: median(recent.filter((h) => h.bestCombo != null).map((h) => h.bestCombo)) || 4,
      winRate: races.length >= 3 ? races.filter((h) => h.position === 1).length / races.length : 0.3,
      usesAuto: recent.some((h) => h.difficulty === 'auto'),
      groupsPlayed: recent.map((h) => groupOf(h.sub))
    };
  }

  function groupOf(sub) {
    const s = window.Questions.SUB_INDEX[sub];
    return s ? s.group : 'mixed';
  }

  // ---------- Is a race a real challenge for this player? ----------

  /** How good the player is at a skill: their AUTO level, or the hardest fixed difficulty they win on. */
  function abilityFor(d, sub) {
    let a = window.Adaptive ? window.Adaptive.levelForSub(sub) : 2.5;
    const F = window.Questions.FIXED_LEVEL;
    (d.history || []).slice(-40).forEach((h) => {
      if (h.sub === sub && F[h.difficulty] && h.position === 1 && h.acc >= 0.9) a = Math.max(a, F[h.difficulty]);
    });
    return a;
  }

  /**
   * A race is "at your level" when it is on AUTO (which always matches the player), or on a
   * fixed difficulty that isn't far below what they can do: e.g. a player who wins on Medium
   * can't finish challenge quests on Easy any more.
   */
  function atLevel(d, r) {
    if (r.cfg.difficulty === 'auto') return true;
    const F = window.Questions.FIXED_LEVEL[r.cfg.difficulty] || 5;
    const ab = abilityFor(d, r.cfg.sub);
    const need = ab >= 4 ? Math.min(8, Math.max(5, ab - 1.5)) : 0;
    return F >= need;
  }

  /** Challenge quests only count for proper races at the player's level, on skills not yet mastered. */
  function challengeRace(d, r) {
    if (r.cfg.mode === 'practice' || r.attempted < 8) return false;
    if (!atLevel(d, r)) return false;
    if (window.Mastery) {
      const m = window.Mastery.status(d, r.cfg.sub, r.cfg.difficulty);
      if (m.mastered && !m.review) return false;
    }
    return true;
  }

  // Questions that need real working out
  const TRICKY = new Set(['add2d_c', 'sub2d_b', 'add3d', 'sub3d', 'div_rem', 'mul_mix_big', 'div_mix_big']);

  const MODES = {
    timed: 'Play a ⏱️ timed race',
    count: 'Play a 🎯 question race',
    practice: 'Do a 📚 Maths Practice session'
  };
  const AT_LEVEL = 'At your level: AUTO, or a difficulty that matches how good you are. 8+ questions, not on a 👑 mastered skill.';

  /**
   * Quest makers.
   *   kind 'play'      – just play (only for new players)
   *   kind 'effort'    – add up over the day, or try something different
   *   kind 'challenge' – play well in a race at your level (see challengeRace)
   */
  const TYPES = {
    // --- play (new players) ---
    races: { kind: 'play', icon: '🏁', make: (p) => ({ target: p.games >= 10 ? 3 : 2 }),
      text: (q) => `Finish ${q.target} races` },
    mode: { kind: 'play', icon: '🎮', make: (p, r) => ({ param: ['timed', 'count', 'practice'][Math.floor(r() * 3)], target: 1 }),
      text: (q) => MODES[q.param] },

    // --- effort ---
    group: { kind: 'effort', icon: '🧮',
      make: (p, r) => {
        const groups = window.Questions.GROUPS.map((g) => g.id);
        // Prefer a kind of maths they haven't played much lately; needs a few good answers too
        const counts = groups.map((g) => p.groupsPlayed.filter((x) => x === g).length);
        const least = Math.min(...counts);
        const options = groups.filter((g, i) => counts[i] <= least + 1);
        return { param: options[Math.floor(r() * options.length)], target: p.games >= 10 ? 10 : 6, v: 2 };
      },
      text: (q) => {
        const g = window.Questions.GROUPS.find((x) => x.id === q.param);
        return q.v === 2 ? `Get ${q.target} answers right in ${g ? g.name : q.param}` : `Play a game of ${g ? g.name : q.param}`;
      } },
    correct: { kind: 'effort', icon: '✅',
      make: (p) => ({ target: clamp(roundTo(p.correct * 3.5, 5), 25, 150) }),
      text: (q) => `Get ${q.target} answers right today` },
    points: { kind: 'effort', icon: '⭐',
      // About 4 races' worth of the stars they usually earn (only stars from races count, not quest rewards)
      make: (p) => ({ target: clamp(roundTo(p.points * 4, 25), 250, 3000) }),
      text: (q) => `Earn ${q.target} ⭐ points from games today` },
    tricky: { kind: 'effort', icon: '🧠',
      make: (p) => ({ target: p.games >= 10 ? 15 : 8 }),
      text: (q) => `Get ${q.target} tricky questions right (carrying, borrowing, remainders, 3-digit or ×11–12)` },

    // --- challenge (only at your level) ---
    win: { kind: 'challenge', icon: '🏆', make: (p) => (p.winRate >= 0.25 || p.games >= 10 ? { param: 1, target: 1 } : { param: 3, target: 1 }),
      text: (q) => (q.param === 1 ? 'Win a race at your level (1st place)' : 'Finish in the top 3 at your level'), note: AT_LEVEL },
    winRow: { kind: 'challenge', icon: '🥇', make: (p) => ({ target: p.winRate >= 0.7 ? 3 : 2 }),
      text: (q) => `Win ${q.target} races in a row at your level`, note: AT_LEVEL + ' A race you don\'t win starts the count again.' },
    speed: { kind: 'challenge', icon: '⚡',
      // About 10% quicker than the player's usual speed, compared with each question's typical time
      make: (p) => ({ param: Math.round(clamp(p.pace * 0.9, 0.45, 2.2) * 100) / 100, target: 1, v: 2 }),
      text: (q) => (q.v === 2 ? 'Answer about 10% faster than your usual speed in a race at your level (80%+ right)' : `Finish a race answering in under ${q.param}s per question`), note: AT_LEVEL },
    accuracy: { kind: 'challenge', icon: '🎯',
      make: (p) => ({ param: clamp(roundTo(p.acc * 100, 5) + 5, 80, 100), target: 1 }),
      text: (q) => (q.param >= 100 ? 'Get every answer right in a race at your level' : `Get ${q.param}% or more right in a race at your level`), note: AT_LEVEL },
    combo: { kind: 'challenge', icon: '🔥',
      make: (p) => ({ target: clamp(Math.round(p.combo) + 3, 6, 25) }),
      text: (q) => `Get ${q.target} answers right in a row in a race at your level`, note: AT_LEVEL },
    levelUp: { kind: 'challenge', icon: '⬆️', needsAuto: true, make: () => ({ target: 1 }),
      text: () => 'Go up an AUTO level in any skill', note: 'Play on AUTO and keep answering well: you move up after a run of good answers.' },
    pb: { kind: 'challenge', icon: '🌟', make: () => ({ target: 1 }),
      text: () => 'Beat one of your personal bests at your level', note: AT_LEVEL }
  };

  /**
   * Make today's quests. New players get one "just play" quest; after that it is one effort
   * quest and two challenge quests, so most days need real skill, not just more races.
   */
  function generate(d, day, seedKey) {
    const r = rng(seedKey + '|' + day);
    const p = profile(d);
    const ids = Object.keys(TYPES);
    const pick = (list) => list[Math.floor(r() * list.length)];
    const ok = (k) => !(TYPES[k].needsAuto && !p.usesAuto);
    const of = (kind) => ids.filter((k) => TYPES[k].kind === kind && ok(k));
    const chosen = [];
    if (p.games < 10) {
      chosen.push(pick(of('play')));
      chosen.push(pick(of('challenge')));
      chosen.push(pick(of('effort')));
    } else {
      chosen.push(pick(of('effort')));
      const ch = of('challenge');
      chosen.push(pick(ch));
      // "win" and "win in a row" together would be too samey
      chosen.push(pick(ch.filter((k) => !chosen.includes(k) && !(chosen.includes('win') && k === 'winRow') && !(chosen.includes('winRow') && k === 'win'))));
    }
    return chosen.map((type) => Object.assign({ type, progress: 0, done: false }, TYPES[type].make(p, r)));
  }

  /** Make sure today's quests exist (new ones after midnight). */
  function ensure() {
    const d = D();
    const today = window.Store.todayStr();
    if (!d.quests || d.quests.day !== today || !Array.isArray(d.quests.list)) {
      d.quests = { day: today, list: generate(d, today, window.Store.account() || 'player'), allDone: false };
      window.Store.save();
    }
    return d.quests;
  }

  /** The race's speed compared with each question's typical time (1 = typical, lower = faster). */
  function paceOf(r) {
    const log = r.log || [];
    const exp = log.reduce((s, l) => s + (l.expected || 0), 0);
    return exp > 0 ? log.reduce((s, l) => s + l.time, 0) / exp : null;
  }

  /** Does one game count towards a quest? Returns how much progress it adds (or null to reset). */
  function progressFor(q, r, points, extra, d) {
    const practice = r.cfg.mode === 'practice';
    const race = !practice && r.attempted >= 3;
    const ch = q.type in TYPES && TYPES[q.type].kind === 'challenge' && q.type !== 'levelUp' ? challengeRace(d, r) : race;
    switch (q.type) {
      case 'races': return race ? 1 : 0;
      case 'mode': return r.cfg.mode === q.param && r.attempted >= 3 ? 1 : 0;
      case 'group':
        if (groupOf(r.cfg.sub) !== q.param) return 0;
        return q.v === 2 ? r.correct : (r.attempted >= 3 ? 1 : 0); // older one-game version
      case 'correct': return r.correct;
      case 'points': return points;
      case 'tricky': return (r.log || []).filter((l) => l.correct && TRICKY.has(l.skill)).length;
      case 'win': return ch && r.position <= q.param ? 1 : 0;
      case 'winRow': return race ? (ch && r.position === 1 ? 1 : null) : 0;
      case 'speed': {
        if (!ch || r.accuracy < 0.8) return 0;
        const pace = paceOf(r);
        if (q.v === 2) return pace != null && pace <= q.param ? 1 : 0;
        return r.avgTime > 0 && r.avgTime <= q.param * 1000 ? 1 : 0;      // older seconds-based version
      }
      case 'accuracy': return ch && r.attempted >= 10 && r.accuracy * 100 >= q.param - 1e-9 ? 1 : 0;
      case 'combo': return ch ? Math.max(0, (r.bestCombo || 0) - q.progress) : 0; // progress = best combo today
      case 'levelUp': return (r.levelUps || 0) > 0 ? 1 : 0;
      case 'pb': return ch && extra && extra.pb ? 1 : 0;
      default: return 0;
    }
  }

  /**
   * Record a finished game. Gives quest rewards straight away.
   * extra: { pb } – whether the game beat a personal best.
   * Returns { completed: [quest], allDone, points, crystals }.
   */
  function record(r, gamePoints, extra) {
    const d = D();
    const qs = ensure();
    const out = { completed: [], allDone: false, points: 0, crystals: 0 };
    for (const q of qs.list) {
      if (q.done) continue;
      const add = progressFor(q, r, gamePoints, extra, d);
      q.progress = add === null ? 0 : Math.min(q.target, q.progress + add);
      if (q.progress >= q.target) {
        q.done = true;
        out.completed.push(q);
        out.points += QUEST_POINTS;
      }
    }
    if (!qs.allDone && qs.list.every((q) => q.done)) {
      qs.allDone = true;
      out.allDone = true;
      out.points += ALL_DONE_POINTS;
      out.crystals += ALL_DONE_CRYSTALS;
    }
    d.points += out.points;
    d.pointsEarned += out.points;
    d.crystals = (d.crystals || 0) + out.crystals;
    d.crystalsEarned = (d.crystalsEarned || 0) + out.crystals;
    return out;
  }

  const text = (q) => TYPES[q.type].text(q);
  const icon = (q) => TYPES[q.type].icon;
  const note = (q) => TYPES[q.type].note || '';

  /** Time until the quests reset at midnight, like "5h 12m". */
  function timeLeft() {
    const now = new Date();
    const mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const mins = Math.max(1, Math.ceil((mid - now) / 60000));
    return mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`;
  }

  window.Quests = { ensure, record, text, icon, note, timeLeft, generate, profile, atLevel, challengeRace, QUEST_POINTS, ALL_DONE_POINTS, ALL_DONE_CRYSTALS };
})();
