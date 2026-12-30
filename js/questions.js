/*
 * Random maths question generators.
 * Every generator takes a difficulty level L (1 = easiest … 10 = hardest) and only ever
 * produces questions that belong to its own skill.
 */
(function () {
  'use strict';

  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const chance = (p) => Math.random() < p;
  const lerp = (a, b, t) => a + (b - a) * t;
  const T = (L) => Math.max(0, Math.min(1, (L - 1) / 9));

  const OP = { add: '+', sub: '−', mul: '×', div: '÷' };

  function q(text, answer, op, flags) {
    return Object.assign({ text, answer: String(answer), op }, flags || {});
  }
  const std = (a, op, b) => `${a} ${OP[op]} ${b} = ?`;

  // ---------- ADDITION ----------
  function add10(L) {
    if (L >= 8 && chance(0.25)) {
      const s = ri(6, 10), a = ri(1, s - 2), b = ri(1, s - a - 1), c = s - a - b;
      return q(`${a} + ${b} + ${c} = ?`, s, 'add', { extra: 1 });
    }
    const maxS = L < 3 ? ri(4, 7) : (L < 5 ? ri(6, 10) : 10);
    const s = L >= 6 && chance(0.6) ? 10 : ri(Math.min(3, maxS), maxS);
    const lo = L >= 4 ? 1 : 0;
    const a = ri(lo, s - lo);
    return q(std(a, 'add', s - a), s, 'add');
  }

  function add1d(L) {
    const maxN = Math.round(lerp(5, 9, T(L)));
    const minN = L >= 6 ? 2 : (L >= 3 ? 1 : 0);
    let a, b;
    const bridge = L >= 5 && chance(lerp(0.3, 0.75, T(L)));
    let tries = 0;
    do { a = ri(minN, maxN); b = ri(minN, maxN); tries++; } while (bridge && a + b <= 10 && tries < 30);
    return q(std(a, 'add', b), a + b, 'add', { carry: a + b > 10 && L >= 5 ? 0.3 : 0 });
  }

  function add2dNoCarry(L) {
    if (L < 3.5) {
      const ua = ri(0, 8), ub = ri(1, 9 - ua), ta = ri(1, Math.round(lerp(3, 8, T(L) * 3)));
      const a = ta * 10 + ua;
      return chance(0.5) ? q(std(a, 'add', ub), a + ub, 'add') : q(std(ub, 'add', a), a + ub, 'add');
    }
    if (L >= 8.5 && chance(0.35)) {
      const ha = ri(1, 8), ta = ri(0, 8), ua = ri(0, 8);
      const tb = ri(1, 9 - ta), ub = ri(0, 9 - ua);
      const a = ha * 100 + ta * 10 + ua, b = tb * 10 + ub;
      return q(std(a, 'add', b), a + b, 'add', { big: true });
    }
    const maxT = Math.round(lerp(4, 8, T(L)));
    const ta = ri(1, maxT - 1), tb = ri(1, Math.min(9 - ta, maxT));
    const ua = ri(0, 9), ub = ri(0, 9 - ua);
    const a = ta * 10 + ua, b = tb * 10 + ub;
    return q(std(a, 'add', b), a + b, 'add');
  }

  function add2dCarry(L) {
    if (L < 3.5) {
      const ua = ri(2, 9), ub = ri(10 - ua, 9), ta = ri(1, 7);
      const a = ta * 10 + ua;
      return q(std(a, 'add', ub), a + ub, 'add', { carry: 1 });
    }
    if (L < 7) {
      const ta = ri(1, 6), tb = ri(1, 7 - ta);
      const ua = ri(1, 9), ub = ri(Math.max(1, 10 - ua), 9);
      const a = ta * 10 + ua, b = tb * 10 + ub;
      return q(std(a, 'add', b), a + b, 'add', { carry: 1 });
    }
    if (L >= 9 && chance(0.3)) {
      // just over 100, e.g. 68 + 57: crossing the hundred in your head
      const ua = ri(1, 9), ub = ri(Math.max(1, 10 - ua), 9);
      const a = ri(5, 9) * 10 + ua, b = ri(4, 8) * 10 + ub;
      return q(std(a, 'add', b), a + b, 'add', { carry: 1.5 });
    }
    const ua = ri(1, 9), ub = ri(Math.max(1, 10 - ua), 9);
    const a = ri(2, 9) * 10 + ua, b = ri(2, 9) * 10 + ub;
    return q(std(a, 'add', b), a + b, 'add', { carry: a + b >= 100 ? 1.5 : 1 });
  }

  // ---------- SUBTRACTION ----------
  function sub10(L) {
    const maxA = L < 3 ? ri(4, 6) : (L < 5 ? ri(6, 10) : 10);
    const a = ri(L < 3 ? 2 : 4, maxA);
    const b = ri(L >= 4 ? 1 : 0, L >= 4 ? a - 1 : a);
    return q(std(a, 'sub', b), a - b, 'sub');
  }

  function sub1d(L) {
    if (L < 4) {
      const a = ri(3, 9), b = ri(1, a);
      return q(std(a, 'sub', b), a - b, 'sub');
    }
    const teen = L >= 7 ? chance(0.85) : chance(0.5);
    let a, b;
    if (teen) {
      a = ri(11, 18);
      b = ri(Math.max(a % 10 + 1, a - 9), 9); // crosses back through ten
    } else {
      a = ri(5, 9); b = ri(1, a - 1);
    }
    return q(std(a, 'sub', b), a - b, 'sub', { carry: teen ? 0.4 : 0 });
  }

  function sub2dNoBorrow(L) {
    if (L < 3.5) {
      const ua = ri(1, 9), ub = ri(1, ua), ta = ri(1, 9);
      const a = ta * 10 + ua;
      return q(std(a, 'sub', ub), a - ub, 'sub');
    }
    if (L >= 8.5 && chance(0.35)) {
      const ha = ri(1, 9), ta = ri(1, 9), ua = ri(1, 9);
      const tb = ri(1, ta), ub = ri(0, ua);
      const a = ha * 100 + ta * 10 + ua, b = tb * 10 + ub;
      return q(std(a, 'sub', b), a - b, 'sub', { big: true });
    }
    const maxT = Math.round(lerp(5, 9, T(L)));
    const ta = ri(2, maxT), tb = ri(1, ta - 1 + (L >= 6 ? 1 : 0));
    const ua = ri(1, 9), ub = ri(0, ua);
    const a = ta * 10 + ua, b = Math.min(tb, ta) * 10 + ub;
    return q(std(a, 'sub', b), a - b, 'sub');
  }

  function sub2dBorrow(L) {
    if (L < 3.5) {
      const ua = ri(0, 8), ub = ri(ua + 1, 9), ta = ri(2, 9);
      const a = ta * 10 + ua;
      return q(std(a, 'sub', ub), a - ub, 'sub', { carry: 1 });
    }
    if (L >= 7 && chance(L >= 9 ? 0.4 : 0.25)) {
      // back across 100, e.g. 123 − 48: still easy to do in your head by bridging 100
      let a, b;
      do { a = ri(101, L >= 9 ? 150 : 130); b = ri(12, 89); } while (b % 10 <= a % 10 || b >= a - 9);
      return q(std(a, 'sub', b), a - b, 'sub', { carry: 1.5, big: true });
    }
    const ta = ri(3, 9), tb = ri(1, ta - 1);
    const ua = ri(0, 8), ub = ri(ua + 1, 9);
    const a = ta * 10 + ua, b = tb * 10 + ub;
    return q(std(a, 'sub', b), a - b, 'sub', { carry: 1 });
  }

  // ---------- MULTIPLICATION ----------
  function tablesFor(L) {
    if (L < 3) return [2, 5, 10];
    if (L < 5) return [2, 3, 4, 5, 10];
    if (L < 7) return [2, 3, 4, 5, 6, 10];
    if (L < 8.5) return [3, 4, 6, 7, 8, 9];
    return [6, 7, 8, 9, 11, 12];
  }

  function mulTables(L) {
    const t = pick(tablesFor(L));
    const maxM = L < 2 ? 5 : (L < 4 ? 10 : 12);
    const m = ri(L >= 5 ? 2 : 1, maxM);
    return (L >= 4 && chance(0.5)) ? q(std(m, 'mul', t), m * t, 'mul') : q(std(t, 'mul', m), m * t, 'mul');
  }

  function mul1d(L) {
    const maxN = Math.round(lerp(5, 9, T(L)));
    const minN = L < 3 ? 0 : (L < 6 ? 1 : 2);
    let a = ri(minN, maxN), b = ri(minN, maxN);
    if (L >= 6 && chance(0.6)) { a = ri(5, 9); b = ri(4, 9); }
    return q(std(a, 'mul', b), a * b, 'mul');
  }

  /** 11 and 12 times tables: the biggest facts, so everything stays within 12 × 12 for mental maths. */
  function mul1112(L) {
    const t = pick([11, 12]), m = ri(L < 7 ? 1 : 2, L < 7 ? 10 : 12);
    return chance(0.5) ? q(std(t, 'mul', m), t * m, 'mul') : q(std(m, 'mul', t), t * m, 'mul');
  }

  function mulMixed(L) {
    if (L >= 5 && chance(lerp(0.15, 0.4, T(L)))) return mul1112(L);
    return chance(0.5) ? mulTables(L) : mul1d(L);
  }

  // ---------- DIVISION ----------
  function divBasic(L) {
    const d = pick(tablesFor(L));
    const qn = ri(1, L < 3 ? 5 : (L < 6 ? 10 : 12));
    return q(std(d * qn, 'div', d), qn, 'div');
  }

  function divRemainder(L) {
    const d = ri(2, Math.round(lerp(3, 9, T(L))));
    const qn = ri(1, L < 4 ? 5 : (L < 7 ? 9 : 12));
    const r = (L >= 8 && chance(0.1)) ? 0 : ri(1, d - 1);
    const n = d * qn + r;
    return q(std(n, 'div', d), r ? `${qn}R${r}` : `${qn}`, 'div', { remainder: true });
  }

  /** Dividing by 11 and 12 (or getting 11 or 12): still within the 12 × 12 tables. */
  function div1112(L) {
    const t = pick([11, 12]), m = ri(2, L < 8 ? 10 : 12);
    return chance(0.6) ? q(std(t * m, 'div', t), m, 'div') : q(std(t * m, 'div', m), t, 'div');
  }

  function divMixed(L) {
    if (L >= 6 && chance(0.3)) return div1112(L);
    return chance(0.6) ? divBasic(L) : divRemainder(L);
  }

  // ---------- MISSING NUMBERS (fill in the blank) ----------
  function missAdd(L) {
    let a, b;
    if (L < 3) { const s = ri(3, 10); a = ri(0, s); b = s - a; }
    else if (L < 6) { const s = ri(8, 20); a = ri(1, s - 1); b = s - a; }
    else { a = ri(10, L < 8 ? 50 : 80); b = ri(5, L < 8 ? 39 : 69); }
    return chance(0.7) ? q(`${a} + ? = ${a + b}`, b, 'add', { missing: true, carry: L >= 6 ? 0.5 : 0 })
                       : q(`? + ${b} = ${a + b}`, a, 'add', { missing: true, carry: L >= 6 ? 0.5 : 0 });
  }

  function missSub(L) {
    let a, b;
    if (L < 3) { a = ri(3, 10); b = ri(1, a - 1); }
    else if (L < 6) { a = ri(11, 20); b = ri(2, 9); }
    else { a = ri(30, L < 8 ? 70 : 99); b = ri(6, a - 10); }
    return chance(0.65) ? q(`${a} − ? = ${a - b}`, b, 'sub', { missing: true, carry: L >= 6 ? 0.5 : 0 })
                        : q(`? − ${b} = ${a - b}`, a, 'sub', { missing: true, carry: L >= 6 ? 0.5 : 0 });
  }

  function missMulDiv(L) {
    const t = pick(tablesFor(L));
    const m = ri(L >= 5 ? 2 : 1, L < 3 ? 5 : (L < 5 ? 10 : 12));
    const p = t * m;
    const r = Math.random();
    if (L < 4 || r < 0.35) return q(`${t} × ? = ${p}`, m, 'mul', { missing: true });
    if (r < 0.6) return q(`? × ${t} = ${p}`, m, 'mul', { missing: true });
    if (r < 0.8) return q(`${p} ÷ ? = ${m}`, t, 'div', { missing: true });
    return q(`? ÷ ${t} = ${m}`, p, 'div', { missing: true });
  }

  // ---------- FRIENDS OF TEN (number pairs that make 10) ----------
  /** A pair that makes 10. Easy levels stick to 1–9; harder levels may include 0 and 10. */
  function tenPair(L) {
    const lo = L >= 5 && chance(0.12) ? 0 : 1;
    const a = ri(lo, 10 - lo);
    return [a, 10 - a];
  }

  function tenSub(L) {
    const [a, b] = tenPair(L);
    return q(std(10, 'sub', a), b, 'sub', { tens: true });
  }

  function tenMiss(L) {
    const [a, b] = tenPair(L);
    const r = Math.random();
    if (L < 4 || r < 0.45) return q(`${a} + ? = 10`, b, 'add', { missing: true, tens: true });
    if (r < 0.75) return q(`? + ${b} = 10`, a, 'add', { missing: true, tens: true });
    return q(`10 − ? = ${b}`, a, 'sub', { missing: true, tens: true });
  }

  // ---------- Category definitions ----------
  const GEN = {
    add10, add1d, add2d_nc: add2dNoCarry, add2d_c: add2dCarry,
    sub10, sub1d, sub2d_nb: sub2dNoBorrow, sub2d_b: sub2dBorrow,
    mul_tab: mulTables, mul1d, mul_mix_big: mulMixed,
    div_basic: divBasic, div_rem: divRemainder, div_mix_big: divMixed,
    miss_add: missAdd, miss_sub: missSub, miss_muldiv: missMulDiv,
    ten_sub: tenSub, ten_miss: tenMiss
  };

  const GROUPS = [
    { id: 'addition', name: 'Addition', icon: '+', colour: '#ff6b6b', subs: [
      { id: 'add10', name: 'Adding to 10', example: '4 + 6' },
      { id: 'add1d', name: 'Single-digit addition', example: '7 + 8' },
      { id: 'add2d_nc', name: 'Double-digit, no carrying', example: '34 + 25' },
      { id: 'add2d_c', name: 'Double-digit with carrying', example: '47 + 38' },
      { id: 'add_mix', name: 'Mixed addition', example: 'All kinds of +', pool: ['add10', 'add1d', 'add2d_nc', 'add2d_c'] }
    ] },
    { id: 'subtraction', name: 'Subtraction', icon: '−', colour: '#4dabf7', subs: [
      { id: 'sub10', name: 'Subtraction within 10', example: '9 − 4' },
      { id: 'sub1d', name: 'Single-digit subtraction', example: '15 − 7' },
      { id: 'sub2d_nb', name: 'Double-digit, no borrowing', example: '68 − 25' },
      { id: 'sub2d_b', name: 'Double-digit with borrowing', example: '52 − 27' },
      { id: 'sub_mix', name: 'Mixed subtraction', example: 'All kinds of −', pool: ['sub10', 'sub1d', 'sub2d_nb', 'sub2d_b'] }
    ] },
    { id: 'multiplication', name: 'Multiplication', icon: '×', colour: '#51cf66', subs: [
      { id: 'mul_tab', name: 'Times tables', example: '6 × 7' },
      { id: 'mul1d', name: 'Single-digit multiplication', example: '8 × 4' },
      { id: 'mul_mix', name: 'Mixed multiplication', example: 'All tables up to 12 × 12', pool: ['mul_tab', 'mul1d', 'mul_mix_big'] }
    ] },
    { id: 'division', name: 'Division', icon: '÷', colour: '#fcc419', subs: [
      { id: 'div_basic', name: 'Basic division', example: '24 ÷ 6' },
      { id: 'div_rem', name: 'Division with remainders', example: '17 ÷ 5 = 3 R 2' },
      { id: 'div_mix', name: 'Mixed division', example: 'All kinds of ÷', pool: ['div_basic', 'div_rem', 'div_mix_big'] }
    ] },
    { id: 'missing', name: 'Missing Numbers', icon: '?', colour: '#ff922b', subs: [
      { id: 'miss_add', name: 'Missing number +', example: '4 + ? = 10' },
      { id: 'miss_sub', name: 'Missing number −', example: '9 − ? = 5' },
      { id: 'miss_muldiv', name: 'Missing number × and ÷', example: '? × 6 = 42' },
      { id: 'miss_mix', name: 'Mixed missing numbers', example: 'All kinds of ?', pool: ['miss_add', 'miss_sub', 'miss_muldiv'] }
    ] },
    { id: 'tens', name: 'Friends of Ten', icon: '🔟', colour: '#20c997', subs: [
      { id: 'ten_sub', name: 'Friends of ten −', example: '10 − 3 = ?' },
      { id: 'ten_miss', name: 'Missing friend', example: '6 + ? = 10' },
      { id: 'ten_mix', name: 'Mixed friends of ten', example: '− and ?', pool: ['ten_sub', 'ten_miss'] }
    ] },
    { id: 'mixed', name: 'Mixed', icon: '🎲', colour: '#cc5de8', subs: [
      { id: 'mix_all', name: 'Everything mixed!', example: '+ − × ÷',
        pool: ['add10', 'add1d', 'add2d_nc', 'add2d_c', 'sub10', 'sub1d', 'sub2d_nb', 'sub2d_b', 'mul_tab', 'mul1d', 'div_basic', 'div_rem'] },
      { id: 'mix_addsub', name: 'Add & subtract', example: '+ and −',
        pool: ['add1d', 'add2d_nc', 'add2d_c', 'sub1d', 'sub2d_nb', 'sub2d_b'] },
      { id: 'mix_muldiv', name: 'Times & divide', example: '× and ÷',
        pool: ['mul_tab', 'mul1d', 'div_basic', 'div_rem'] }
    ] }
  ];

  // Names for the hidden "big number" generators used inside mixed sets
  const HIDDEN = {
    mul_mix_big: '11 and 12 times tables', div_mix_big: 'Dividing with 11 and 12'
  };

  const SUB_INDEX = {};
  GROUPS.forEach((g) => g.subs.forEach((s) => { SUB_INDEX[s.id] = Object.assign({ group: g.id }, s); }));
  Object.keys(HIDDEN).forEach((k) => { SUB_INDEX[k] = { id: k, name: HIDDEN[k], group: k.startsWith('mul') ? 'multiplication' : 'division', hidden: true }; });

  /** Concrete skills that have their own generator (and their own AUTO ability level). */
  const CONCRETE = Object.keys(GEN);

  const FIXED_LEVEL = { easy: 2.5, medium: 5, hard: 8 };

  /** Estimate a fair answering time (ms) for a question, used for speed boosts and bots. */
  function expectedTime(qn) {
    const digits = qn.answer.replace('R', '').length;
    let t = 2000 + 900 * (digits - 1);
    t += { add: 0, sub: 400, mul: 500, div: 1000 }[qn.op];
    if (qn.carry) t += 1500 * qn.carry;
    if (qn.missing) t += qn.tens ? 500 : 1000;
    if (qn.remainder) t += 2500;
    if (qn.big) t += 1500;
    if (qn.extra) t += 1200;
    return t;
  }

  function concreteFor(subId) {
    const s = SUB_INDEX[subId];
    return s && s.pool ? pick(s.pool) : subId;
  }

  const Questions = {
    GROUPS, SUB_INDEX, CONCRETE, FIXED_LEVEL,

    /**
     * Generate a question for the chosen skill.
     * @param {string} subId   chosen skill (may be a mixed set)
     * @param {function} levelFor (concreteId) → level number
     * @param {Set<string>} recent recently asked question texts to avoid repeats
     */
    generate(subId, levelFor, recent) {
      let best = null;
      for (let i = 0; i < 30; i++) {
        const concrete = concreteFor(subId);
        const level = levelFor(concrete);
        const qn = GEN[concrete](level);
        qn.skill = concrete;
        qn.level = level;
        qn.level = level;
        best = qn;
        if (!recent || !recent.has(qn.text)) break;
      }
      best.expected = expectedTime(best);
      return best;
    },

    /** Average expected time for a skill at a level (used to place the finish line). */
    averageExpected(subId, levelFor) {
      let sum = 0;
      for (let i = 0; i < 24; i++) sum += this.generate(subId, levelFor).expected;
      return sum / 24;
    },

    /** Compare a typed answer ("12", "7R3") against the correct one. */
    check(input, answer) {
      const norm = (s) => {
        const parts = String(s).toUpperCase().replace(/\s+/g, '').split('R');
        const qn = parseInt(parts[0], 10);
        const r = parts.length > 1 && parts[1] !== '' ? parseInt(parts[1], 10) : 0;
        return { qn, r, valid: !isNaN(qn) && !isNaN(r) && parts.length <= 2 };
      };
      const a = norm(input), b = norm(answer);
      return a.valid && a.qn === b.qn && a.r === b.r;
    },

    /** Human-friendly answer, e.g. "7 R 3". */
    pretty(answer) { return String(answer).replace('R', ' R '); },

    levelFor(difficulty, abilityGetter) {
      if (difficulty === 'auto') return (concrete) => abilityGetter(concrete);
      const L = FIXED_LEVEL[difficulty] || 5;
      return () => L;
    }
  };

  window.Questions = Questions;
})();
