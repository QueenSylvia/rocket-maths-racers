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

  // Double-digit questions only ever use numbers from 10 to 99: both numbers AND the answer.
  // Harder levels use bigger tens instead of bigger numbers.
  const tensMax = (L, lo, hi) => Math.round(lerp(lo, hi, T(L)));

  function add2dNoCarry(L) {
    const top = tensMax(L, 5, 9);                 // biggest tens digit in the answer
    const ta = ri(1, top - 1), tb = ri(1, top - ta);
    const ua = ri(0, 9), ub = ri(0, 9 - ua);      // ones never add past 9: no carrying
    const a = ta * 10 + ua, b = tb * 10 + ub;
    return q(std(a, 'add', b), a + b, 'add');
  }

  function add2dCarry(L) {
    const top = tensMax(L, 5, 9);                 // biggest tens digit in the answer
    const ta = ri(1, top - 2), tb = ri(1, top - 1 - ta);
    const ua = ri(1, 9), ub = ri(Math.max(1, 10 - ua), 9); // ones add to 10 or more: one carry
    const a = ta * 10 + ua, b = tb * 10 + ub;
    return q(std(a, 'add', b), a + b, 'add', { carry: 1 });
  }

  /**
   * 3-digit + 2-digit (only used inside the mixed sets, to pull ideas together):
   * easy levels never carry (342 + 25), then the ones carry (347 + 28),
   * and the hardest carry into the hundreds too (365 + 48).
   */
  function add3d(L) {
    const h = ri(1, 8);
    let ta, tb, ua, ub;
    if (L < 4) { ta = ri(0, 7); tb = ri(1, 8 - ta); ua = ri(0, 8); ub = ri(0, 9 - ua); }
    else if (L < 7 || chance(0.4)) { ta = ri(0, 7); tb = ri(1, 8 - ta); ua = ri(1, 9); ub = ri(Math.max(1, 10 - ua), 9); }
    else { ta = ri(3, 9); tb = ri(Math.max(1, 10 - ta), 9); ua = ri(0, 9); ub = ri(0, 9); }
    const a = h * 100 + ta * 10 + ua, b = tb * 10 + ub;
    const carry = (ua + ub >= 10 ? 1 : 0) + (ta + tb + (ua + ub >= 10 ? 1 : 0) >= 10 ? 0.5 : 0);
    return q(std(a, 'add', b), a + b, 'add', { carry, big: true });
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
    const ta = ri(2, tensMax(L, 5, 9)), tb = ri(1, ta - 1);  // answer keeps at least one ten
    const ua = ri(0, 9), ub = ri(0, ua);                       // no borrowing
    const a = ta * 10 + ua, b = tb * 10 + ub;
    return q(std(a, 'sub', b), a - b, 'sub');
  }

  function sub2dBorrow(L) {
    const ta = ri(3, tensMax(L, 5, 9)), tb = ri(1, ta - 2);  // answer stays 10 or more
    const ua = ri(0, 8), ub = ri(ua + 1, 9);                   // ones need borrowing
    const a = ta * 10 + ua, b = tb * 10 + ub;
    return q(std(a, 'sub', b), a - b, 'sub', { carry: 1 });
  }

  /**
   * 3-digit − 2-digit (only used inside the mixed sets): easy levels never borrow (487 − 23),
   * then the ones borrow (452 − 27), and the hardest go back across a hundred (423 − 58).
   */
  function sub3d(L) {
    const h = ri(2, 9);
    let ta, tb, ua, ub;
    if (L < 4) { ta = ri(2, 9); tb = ri(1, ta); ua = ri(0, 9); ub = ri(0, ua); }
    else if (L < 7 || chance(0.4)) { ta = ri(2, 9); tb = ri(1, ta - 1); ua = ri(0, 8); ub = ri(ua + 1, 9); }
    else { ta = ri(0, 7); tb = ri(ta + 1, 9); ua = ri(0, 9); ub = ri(0, 9); }
    const a = h * 100 + ta * 10 + ua, b = tb * 10 + ub;
    const borrow = (ub > ua ? 1 : 0) + (tb + (ub > ua ? 1 : 0) > ta ? 0.5 : 0);
    return q(std(a, 'sub', b), a - b, 'sub', { carry: borrow, big: true });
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
    add10, add1d, add2d_nc: add2dNoCarry, add2d_c: add2dCarry, add3d,
    sub10, sub1d, sub2d_nb: sub2dNoBorrow, sub2d_b: sub2dBorrow, sub3d,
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
      { id: 'add_mix', name: 'Mixed addition', example: 'All kinds of +, even 345 + 28', pool: ['add10', 'add1d', 'add2d_nc', 'add2d_c', 'add3d'] }
    ] },
    { id: 'subtraction', name: 'Subtraction', icon: '−', colour: '#4dabf7', subs: [
      { id: 'sub10', name: 'Subtraction within 10', example: '9 − 4' },
      { id: 'sub1d', name: 'Single-digit subtraction', example: '15 − 7' },
      { id: 'sub2d_nb', name: 'Double-digit, no borrowing', example: '68 − 25' },
      { id: 'sub2d_b', name: 'Double-digit with borrowing', example: '52 − 27' },
      { id: 'sub_mix', name: 'Mixed subtraction', example: 'All kinds of −, even 452 − 27', pool: ['sub10', 'sub1d', 'sub2d_nb', 'sub2d_b', 'sub3d'] }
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
        pool: ['add10', 'add1d', 'add2d_nc', 'add2d_c', 'add3d', 'sub10', 'sub1d', 'sub2d_nb', 'sub2d_b', 'sub3d', 'mul_tab', 'mul1d', 'div_basic', 'div_rem'] },
      { id: 'mix_addsub', name: 'Add & subtract', example: '+ and −',
        pool: ['add1d', 'add2d_nc', 'add2d_c', 'add3d', 'sub1d', 'sub2d_nb', 'sub2d_b', 'sub3d'] },
      { id: 'mix_muldiv', name: 'Times & divide', example: '× and ÷',
        pool: ['mul_tab', 'mul1d', 'div_basic', 'div_rem'] }
    ] }
  ];

  // Names for the hidden "big number" generators used inside mixed sets
  const HIDDEN = {
    mul_mix_big: '11 and 12 times tables', div_mix_big: 'Dividing with 11 and 12',
    add3d: '3-digit + 2-digit', sub3d: '3-digit − 2-digit'
  };
  const HIDDEN_GROUP = { mul_mix_big: 'multiplication', div_mix_big: 'division', add3d: 'addition', sub3d: 'subtraction' };

  const SUB_INDEX = {};
  GROUPS.forEach((g) => g.subs.forEach((s) => { SUB_INDEX[s.id] = Object.assign({ group: g.id }, s); }));
  Object.keys(HIDDEN).forEach((k) => { SUB_INDEX[k] = { id: k, name: HIDDEN[k], group: HIDDEN_GROUP[k], hidden: true }; });

  /** Concrete skills that have their own generator (and their own AUTO ability level). */
  const CONCRETE = Object.keys(GEN);

  const FIXED_LEVEL = { easy: 2.5, medium: 5, hard: 8 };

  /*
   * Typical answer times (ms) for a confident primary-school student, including reading the
   * question and tapping the answer on a touch keypad. They are used for the speed bonus, the
   * bots' pace, AUTO levelling and spotting rushed guesses, so they need to be realistic:
   * a known fact is quick, but carrying, borrowing and remainders need real thinking time.
   */
  const BASE_TIME = {
    add10: 2200, add1d: 2600, add2d_nc: 4500, add2d_c: 6500, add3d: 5500,
    sub10: 2500, sub1d: 2800, sub2d_nb: 5000, sub2d_b: 8000, sub3d: 6000,
    mul_tab: 3000, mul1d: 3000, mul_mix_big: 3000,
    div_basic: 3800, div_rem: 7000, div_mix_big: 3800,
    miss_add: 3500, miss_sub: 3800, miss_muldiv: 4500,
    ten_sub: 2200, ten_miss: 2300
  };
  const EASY_FACTORS = new Set([0, 1, 2, 5, 10]);

  /** Extra time for times-table facts: ×2, ×5, ×10 are quick; 6–9 and 11–12 take longer. */
  function factTime(x, y) {
    if (EASY_FACTORS.has(x) || EASY_FACTORS.has(y)) return -600;
    let t = 0;
    if (x >= 6 && y >= 6) t += 900;         // e.g. 7 × 8
    if (x >= 11 || y >= 11) t += 600;       // 11 and 12 tables
    return t;
  }

  /** Estimate a fair answering time (ms) for a question. */
  function expectedTime(qn) {
    const nums = (qn.text.match(/\d+/g) || []).map(Number);
    const digits = qn.answer.replace('R', '').length;
    let t = BASE_TIME[qn.skill] || 4000;
    t += 300 * (digits - 1);                                   // tapping a longer answer
    switch (qn.skill) {
      case 'add1d': case 'sub1d': if (qn.carry) t += 1000; break; // bridging through 10 (8 + 7, 15 − 8)
      case 'add2d_nc': case 'add2d_c': case 'sub2d_nb': case 'sub2d_b':
        t += 80 * Math.floor(Math.max(nums[0], nums[1]) / 10);  // bigger tens take a little longer
        break;
      case 'add3d': t += qn.carry >= 1.5 ? 3500 : (qn.carry ? 2000 : 0); break;
      case 'sub3d': t += qn.carry >= 1.5 ? 4500 : (qn.carry ? 3000 : 0); break;
      case 'mul_tab': case 'mul1d': case 'mul_mix_big': t += factTime(nums[0], nums[1]); break;
      case 'div_basic': case 'div_mix_big': t += factTime(nums[1], Number(qn.answer)); break;
      case 'div_rem': t += 300; break;                          // also tapping R
      case 'miss_add': case 'miss_sub': if (qn.carry) t += 3500; break; // 2-digit missing numbers
      case 'miss_muldiv': {
        const [a, b] = nums;
        t += factTime(a, b) + (qn.op === 'div' ? 800 : 0);
        break;
      }
      default: break;
    }
    if (qn.extra) t += 1800;                                   // three numbers to add
    return Math.max(1500, t);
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
