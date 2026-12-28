/* Daily quests: three new quests every day (after midnight, device time).
 * Targets are personalised from the player's recent games so they are doable but a bit of a
 * stretch: e.g. the speed quest asks for a little faster than the player's usual answer time.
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
      acc: median(races.map((h) => h.acc)) || 0.8,
      correct: median(races.map((h) => h.correct)) || 8,
      points: median(races.map((h) => h.points)) || 60,
      combo: median(recent.filter((h) => h.bestCombo != null).map((h) => h.bestCombo)) || 4,
      winRate: races.length >= 3 ? races.filter((h) => h.position === 1).length / races.length : 0.3,
      groupsPlayed: recent.map((h) => groupOf(h.sub))
    };
  }

  function groupOf(sub) {
    const s = window.Questions.SUB_INDEX[sub];
    return s ? s.group : 'mixed';
  }

  const MODES = {
    timed: 'Play a ⏱️ timed race',
    count: 'Play a 🎯 question race',
    practice: 'Do a 📚 Maths Practice session'
  };

  /** Quest makers. kind: 'play' (just play), 'skill' (play well), 'total' (add up over the day). */
  const TYPES = {
    races: { kind: 'play', icon: '🏁', make: (p, r) => ({ target: p.games >= 10 ? 3 : 2 }),
      text: (q) => `Finish ${q.target} races` },
    mode: { kind: 'play', icon: '🎮', make: (p, r) => ({ param: ['timed', 'count', 'practice'][Math.floor(r() * 3)], target: 1 }),
      text: (q) => MODES[q.param] },
    group: { kind: 'play', icon: '🧮',
      make: (p, r) => {
        const groups = window.Questions.GROUPS.map((g) => g.id);
        // Prefer a kind of maths they haven't played much lately
        const counts = groups.map((g) => p.groupsPlayed.filter((x) => x === g).length);
        const least = Math.min(...counts);
        const options = groups.filter((g, i) => counts[i] <= least + 1);
        return { param: options[Math.floor(r() * options.length)], target: 1 };
      },
      text: (q) => {
        const g = window.Questions.GROUPS.find((x) => x.id === q.param);
        return `Play a game of ${g ? g.name : q.param}`;
      } },
    win: { kind: 'skill', icon: '🏆',
      make: (p) => (p.winRate >= 0.25 ? { param: 1, target: 1 } : { param: 3, target: 1 }),
      text: (q) => (q.param === 1 ? 'Win a race (1st place)' : 'Finish a race in the top 3') },
    speed: { kind: 'skill', icon: '⚡',
      // A little faster than usual (about 10%), rounded to half a second
      make: (p) => ({ param: clamp(Math.ceil(p.avgTime * 0.9 * 2) / 2, 1.5, 15), target: 1 }),
      text: (q) => `Finish a race answering in under ${q.param}s per question` },
    accuracy: { kind: 'skill', icon: '🎯',
      make: (p) => ({ param: clamp(roundTo(p.acc * 100, 5) + 5, 70, 100), target: 1 }),
      text: (q) => (q.param >= 100 ? 'Finish a race with every answer right (10+ questions)' : `Finish a race with ${q.param}% or more right (10+ questions)`) },
    combo: { kind: 'skill', icon: '🔥',
      make: (p) => ({ target: clamp(Math.round(p.combo) + 2, 4, 25) }),
      text: (q) => `Get ${q.target} answers right in a row` },
    correct: { kind: 'total', icon: '✅',
      make: (p) => ({ target: clamp(roundTo(p.correct * 2.5, 5), 15, 150) }),
      text: (q) => `Get ${q.target} answers right today` },
    points: { kind: 'total', icon: '⭐',
      make: (p) => ({ target: clamp(roundTo(p.points * 2, 10), 80, 2000) }),
      text: (q) => `Earn ${q.target} ⭐ points from games today` }
  };

  /** Make today's three quests: one "play", one "skill" and one more of any kind. */
  function generate(d, day, seedKey) {
    const r = rng(seedKey + '|' + day);
    const p = profile(d);
    const ids = Object.keys(TYPES);
    const pick = (list) => list[Math.floor(r() * list.length)];
    const chosen = [];
    chosen.push(pick(ids.filter((k) => TYPES[k].kind === 'play')));
    chosen.push(pick(ids.filter((k) => TYPES[k].kind === 'skill')));
    chosen.push(pick(ids.filter((k) => !chosen.includes(k) && !(k === 'races' && chosen.includes('mode')) && !(k === 'mode' && chosen.includes('races')))));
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

  /** Does one game count towards a quest? Returns how much progress it adds. */
  function progressFor(q, r, points) {
    const practice = r.cfg.mode === 'practice';
    const race = !practice && r.attempted >= 3;
    switch (q.type) {
      case 'races': return race ? 1 : 0;
      case 'mode': return r.cfg.mode === q.param && r.attempted >= 3 ? 1 : 0;
      case 'group': return groupOf(r.cfg.sub) === q.param && r.attempted >= 3 ? 1 : 0;
      case 'win': return race && r.position <= q.param ? 1 : 0;
      case 'speed': return race && r.attempted >= 5 && r.avgTime > 0 && r.avgTime <= q.param * 1000 ? 1 : 0;
      case 'accuracy': return race && r.attempted >= 10 && r.accuracy * 100 >= q.param - 1e-9 ? 1 : 0;
      case 'combo': return Math.max(0, (r.bestCombo || 0) - q.progress); // progress = best combo today
      case 'correct': return r.correct;
      case 'points': return points;
      default: return 0;
    }
  }

  /**
   * Record a finished game. Gives quest rewards straight away.
   * Returns { completed: [quest], allDone, points, crystals }.
   */
  function record(r, gamePoints) {
    const d = D();
    const qs = ensure();
    const out = { completed: [], allDone: false, points: 0, crystals: 0 };
    for (const q of qs.list) {
      if (q.done) continue;
      q.progress = Math.min(q.target, q.progress + progressFor(q, r, gamePoints));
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

  /** Time until the quests reset at midnight, like "5h 12m". */
  function timeLeft() {
    const now = new Date();
    const mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const mins = Math.max(1, Math.ceil((mid - now) / 60000));
    return mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`;
  }

  window.Quests = { ensure, record, text, icon, timeLeft, generate, profile, QUEST_POINTS, ALL_DONE_POINTS, ALL_DONE_CRYSTALS };
})();
