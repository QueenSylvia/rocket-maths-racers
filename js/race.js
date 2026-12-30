/* The race engine: question flow, player movement, computer opponents, timers and finish logic. */
(function () {
  'use strict';

  const FEEDBACK_OK = 650;     // pause after a correct answer (ms)
  const FEEDBACK_BAD = 1800;   // pause after a wrong answer, long enough to read the correct answer
  const FINISH_FACTOR = 0.72;  // where the finish line sits relative to a typical run
  const MAX_INPUT = 6;

  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);

  /**
   * Distance earned by a correct answer. Accuracy matters most: a wrong answer earns nothing and
   * resets the combo. Speed adds at most ~20% and a run of correct answers adds up to 10%.
   */
  function moveFor(timeMs, expected, combo) {
    const sf = clamp((1.5 * expected - timeMs) / (1.1 * expected), 0, 1);
    return { dist: 0.7 + 0.2 * sf + Math.min(combo, 3) * (0.1 / 3), sf };
  }

  /** Random answer-time multiplier with a natural long tail (a bot sometimes "thinks" longer). */
  function jitter() {
    const g = (Math.random() + Math.random() + Math.random()) / 3; // ~normal around 0.5
    return 0.65 + g * 0.7 + (Math.random() < 0.08 ? rand(0.3, 0.8) : 0);
  }

  let S = null;            // current race state
  let hooks = {};
  let rafId = null;
  let timeouts = [];

  function later(fn, ms) { const id = setTimeout(fn, ms); timeouts.push(id); return id; }
  function clearAll() { timeouts.forEach(clearTimeout); timeouts = []; cancelAnimationFrame(rafId); rafId = null; }

  function ordinal(n) {
    const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }

  function fmtTime(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
  }
  function fmtElapsed(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
  }

  // ---------- Bots ----------
  function makeBots(count, pa) {
    // Tiers give a spread of strong → gentle opponents; values are randomised within limits.
    const tiers = [
      { acc: [0.03, 0.07], mult: [0.9, 1.0] },
      { acc: [-0.03, 0.03], mult: [0.97, 1.1] },
      { acc: [-0.09, -0.04], mult: [1.05, 1.22] },
      { acc: [-0.17, -0.1], mult: [1.15, 1.4] },
      { acc: [-0.06, 0.0], mult: [1.0, 1.18] }
    ];
    const names = window.Catalog.randomNames(count, window.Store.data.name);
    const bots = [];
    for (let i = 0; i < count; i++) {
      const t = tiers[i];
      bots.push({
        id: 'bot' + i,
        name: names[i],
        rocket: window.Catalog.randomRocket(),
        isPlayer: false,
        acc: clamp(pa + rand(t.acc[0], t.acc[1]), 0.5, 0.96),
        mult: rand(t.mult[0], t.mult[1]),
        dist: 0, answered: 0, correct: 0, combo: 0, finishedAt: null,
        nextAt: 0, disp: 0
      });
    }
    // shuffle lane order so the strongest bot is not always in the same lane
    return bots.sort(() => Math.random() - 0.5);
  }

  function botAnswerTime(bot) {
    return S.avgExp * S.pace * bot.mult * jitter();
  }

  function updateBots(now) {
    for (const b of S.bots) {
      if (S.mode === 'count' && b.answered >= S.setting) continue;
      if (now < b.nextAt) continue;
      const t = b.pendingTime;
      b.answered++;
      const correct = Math.random() < b.acc;
      if (correct) {
        const m = moveFor(t, S.avgExp, b.combo);
        b.dist += m.dist; b.correct++; b.combo++;
        if (m.sf > 0.6) flashRacer(b, 'boost');
      } else {
        b.combo = 0;
      }
      b.pendingTime = botAnswerTime(b);
      b.nextAt = now + (correct ? FEEDBACK_OK : FEEDBACK_BAD) + b.pendingTime;
    }
  }

  // ---------- Track rendering ----------
  function buildTrack() {
    const lanes = $('lanes');
    lanes.innerHTML = '';
    S.racers.forEach((r) => {
      const lane = document.createElement('div');
      lane.className = 'lane' + (r.isPlayer ? ' lane-player' : '');
      lane.innerHTML = `<div class="racer${r.isPlayer ? ' is-player' : ''}">` +
        `<span class="tag">${r.isPlayer ? '⭐ ' : ''}${escapeHtml(r.name)}</span>` +
        window.RocketArt.render(r.rocket) + `</div>`;
      lanes.appendChild(lane);
      r.el = lane.querySelector('.racer');
    });
    measure();
  }

  function measure() {
    if (!S || !S.racers.length || !S.racers[0].el) return;
    const lane = S.racers[0].el.parentElement;
    const w = lane.clientWidth;
    const rw = S.racers[0].el.offsetWidth || 70;
    S.geo = { start: 6, finish: Math.max(60, w - 54 - rw), park: Math.max(60, w - 54 - rw) + 34 };
    const track = $('track');
    track.style.setProperty('--start-x', (6 + rw) + 'px');
    track.style.setProperty('--finish-x', (w - 54) + 'px');
  }

  function targetX(r) {
    const g = S.geo;
    if (r.finishedAt != null) return g.park;
    return g.start + clamp(r.dist / S.F, 0, 1) * (g.finish - g.start);
  }

  function render(dt) {
    for (const r of S.racers) {
      const tx = targetX(r);
      r.disp += (tx - r.disp) * clamp(dt * 0.006, 0, 1);
      r.el.style.transform = `translateX(${r.disp.toFixed(1)}px)`;
    }
  }

  function flashRacer(r, cls) {
    if (!r.el) return;
    r.el.classList.remove(cls);
    void r.el.offsetWidth; // restart animation
    r.el.classList.add(cls);
    later(() => r.el && r.el.classList.remove(cls), 800);
  }

  function ranking() {
    return S.racers.slice().sort((a, b) => {
      if (a.finishedAt != null && b.finishedAt != null) return a.finishedAt - b.finishedAt;
      if (a.finishedAt != null) return -1;
      if (b.finishedAt != null) return 1;
      return b.dist - a.dist;
    });
  }

  function banner(text, cls) {
    const b = $('raceBanner');
    b.className = 'race-banner show ' + (cls || '');
    b.innerHTML = text;
    later(() => { b.className = 'race-banner'; }, 1600);
  }

  // ---------- Main loop ----------
  let lastFrame = 0;
  function tick(ts) {
    if (!S || S.over) return;
    const dt = Math.min(64, ts - lastFrame); lastFrame = ts;
    const now = performance.now() - S.t0;

    if (S.finishing) {
      // Player has crossed the line: clock stopped, rockets glide on until the results appear.
    } else if (S.mode === 'timed') {
      const left = S.setting * 1000 - now;
      $('timerValue').textContent = fmtTime(left);
      $('timerValue').parentElement.classList.toggle('hurry', left <= 10000);
      if (left <= 0) { endRace(); return; }
      if (left <= 5000 && Math.ceil(left / 1000) !== S.lastBeep) {
        S.lastBeep = Math.ceil(left / 1000);
        window.Sound.play('tick');
      }
    } else {
      $('timerValue').textContent = fmtElapsed(now);
    }

    if (S.mode !== 'practice') {
      updateBots(now);
      for (const r of S.racers) {
        if (r.finishedAt == null && r.dist >= S.F) {
          r.finishedAt = now;
          r.el.classList.add('finished');
          if (r.isPlayer) {
            // Crossing the finish line ends the race.
            const place = ranking().indexOf(r) + 1;
            S.finishing = true;
            S.accepting = false;
            $('timerValue').textContent = S.mode === 'timed' ? fmtTime(S.setting * 1000 - now) : fmtElapsed(now);
            $('timerValue').parentElement.classList.remove('hurry');
            window.Sound.play('finish');
            window.App.confetti(place === 1 ? 80 : 40);
            banner(`🏁 You crossed the finish line in <b>${ordinal(place)}</b> place!`, 'win');
            later(endRace, 2200);
          }
        }
      }
      render(dt);
      const place = ranking().indexOf(S.player) + 1;
      if (place !== S.place) {
        S.place = place;
        const el = $('placeValue');
        el.textContent = ordinal(place);
        el.parentElement.classList.remove('pop'); void el.offsetWidth; el.parentElement.classList.add('pop');
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  // ---------- Questions ----------
  function nextQuestion() {
    if (!S || S.over) return;
    const q = window.Questions.generate(S.sub, S.levelFor, new Set(S.recent));
    S.recent.push(q.text);
    if (S.recent.length > 15) S.recent.shift();
    S.q = q;
    S.input = '';
    const qt = $('qtext');
    qt.textContent = q.text;
    qt.classList.remove('q-in'); void qt.offsetWidth; qt.classList.add('q-in');
    qt.classList.toggle('long', q.text.length > 13);
    $('qcard').className = 'qcard';
    $('feedback').innerHTML = q.remainder ? '<span class="hint">Type the remainder with <b>R</b>, like 5 R 2</span>' : '';
    $('numpad').classList.toggle('show-r', !!q.remainder);
    updateLevelChip();
    renderInput();
    if (window.Scratch) window.Scratch.onQuestion(q);
    S.qStart = performance.now();
    S.accepting = true;
  }

  function updateLevelChip() {
    const chip = $('levelChip');
    if (S.difficulty === 'auto') {
      const lab = window.Adaptive.label(window.Adaptive.level(S.q.skill));
      chip.innerHTML = `${lab.icon} AUTO · ${lab.name}`;
      chip.style.setProperty('--chip', lab.colour);
    } else {
      chip.innerHTML = { easy: '🟢 Easy', medium: '🟠 Medium', hard: '🔴 Hard' }[S.difficulty];
      chip.style.setProperty('--chip', '#ffffff');
    }
  }

  function renderInput() {
    const box = $('answerBox');
    box.textContent = S.input ? window.Questions.pretty(S.input) : '';
    box.classList.toggle('empty', !S.input);
  }

  function press(key) {
    if (!S || !S.accepting) return;
    if (/^[0-9]$/.test(key)) {
      if (S.input.length >= MAX_INPUT) return;
      if (S.input === '0') S.input = '';
      S.input += key;
    } else if (key === 'R') {
      if (!S.q.remainder || !S.input || S.input.includes('R')) return;
      S.input += 'R';
    } else if (key === 'back') {
      S.input = S.input.slice(0, -1);
    } else if (key === 'clear') {
      S.input = '';
    } else if (key === 'enter') {
      submit();
      return;
    }
    window.Sound.play('click');
    renderInput();
  }

  function submit() {
    if (!S.input || S.input.endsWith('R')) {
      const box = $('answerBox');
      box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
      window.Sound.play('error');
      return;
    }
    S.accepting = false;
    const q = S.q;
    const t = performance.now() - S.qStart;
    const correct = window.Questions.check(S.input, q.answer);
    S.lastSubmit = performance.now() - S.t0;
    const p = S.player;
    p.answered++;
    S.log.push({ skill: q.skill, correct, time: t, expected: q.expected, text: q.text, level: q.level });

    // Update the AUTO ability estimate (only AUTO races change the level).
    const res = window.Adaptive.record(q.skill, correct, t, q.expected, S.difficulty === 'auto');
    const data = window.Store.data;
    data.pace = clamp(data.pace * 0.93 + 0.07 * clamp(t / q.expected, 0.3, 3), 0.5, 2.5);
    data.accEst = clamp(data.accEst * 0.95 + 0.05 * (correct ? 1 : 0), 0.4, 0.98);

    const card = $('qcard');
    if (correct) {
      const m = moveFor(t, q.expected, p.combo);
      if (S.mode !== 'practice') p.dist += m.dist;
      p.correct++; p.combo++;
      S.bestCombo = Math.max(S.bestCombo, p.combo);
      card.className = 'qcard correct';
      let msg = m.sf > 0.7 ? '🚀 SUPER BOOST!' : m.sf > 0.35 ? '⚡ Boost!' : '✔ Correct!';
      if (p.combo >= 3) msg += ` <span class="combo">🔥 ${p.combo} in a row</span>`;
      $('feedback').innerHTML = `<span class="good">${msg}</span>`;
      window.Sound.play('correct');
      if (S.mode !== 'practice') {
        window.Sound.play(m.sf > 0.7 ? 'superBoost' : 'boost');
        window.Sound.engineBoost(m.sf);
        flashRacer(p, m.sf > 0.7 ? 'super' : 'boost');
        window.Starfield.setSpeed(6 + m.sf * 6);
        later(() => window.Starfield.setSpeed(2.5), 700);
      }
    } else {
      p.combo = 0;
      card.className = 'qcard wrong';
      const tries = ['Good try!', 'Nearly!', 'Keep going!', 'You\'ve got this!'];
      $('feedback').innerHTML = `<span class="gentle">${tries[Math.floor(Math.random() * tries.length)]} ` +
        `The answer is <b>${window.Questions.pretty(q.answer)}</b></span>`;
      window.Sound.play('incorrect');
    }
    if (res.delta > 0) {
      S.levelUps++;
      const lab = window.Adaptive.label(res.level);
      window.App.toast(`⬆️ Level up! Trickier questions coming · ${lab.icon} ${lab.name}`);
      window.Sound.play('levelUp');
    }
    $('qCountValue').textContent = S.mode === 'count' ? `${p.answered}/${S.setting}` : p.answered;
    $('correctValue').textContent = p.correct;

    later(() => {
      if (!S || S.over || S.finishing) return;
      if (S.mode === 'count' && p.answered >= S.setting) { endRace(); return; }
      nextQuestion();
    }, correct ? FEEDBACK_OK : FEEDBACK_BAD);
  }

  // ---------- Start / end ----------
  function countdown(done) {
    const cd = $('countdown');
    const steps = ['3', '2', '1', 'GO!'];
    let i = 0;
    cd.classList.add('show');
    const step = () => {
      if (!S || S.over) return;
      if (i >= steps.length) { cd.classList.remove('show'); cd.innerHTML = ''; done(); return; }
      cd.innerHTML = `<span class="cd-num ${steps[i] === 'GO!' ? 'go' : ''}">${steps[i]}</span>`;
      window.Sound.play(steps[i] === 'GO!' ? 'go' : 'countdown');
      i++;
      later(step, i === steps.length ? 500 : 800);
    };
    step();
  }

  function start(cfg, h) {
    if (window.Scratch) window.Scratch.reset();
    clearAll();
    hooks = h || {};
    const data = window.Store.data;
    const levelFor = window.Questions.levelFor(cfg.difficulty, (k) => window.Adaptive.level(k));
    const avgExp = window.Questions.averageExpected(cfg.sub, levelFor);
    const pace = clamp(data.pace, 0.6, 2.2);
    const pa = clamp(data.accEst, 0.55, 0.95);
    const cycle = avgExp * pace + FEEDBACK_OK * pa + FEEDBACK_BAD * (1 - pa);
    const expectedQ = cfg.mode === 'timed' ? (cfg.setting * 1000) / cycle : cfg.setting;

    const player = {
      id: 'player', name: data.name || 'You', rocket: Object.assign({}, data.rocket), isPlayer: true,
      dist: 0, answered: 0, correct: 0, combo: 0, finishedAt: null, disp: 0
    };
    const bots = cfg.mode === 'practice' ? [] : makeBots(Math.random() < 0.5 ? 4 : 5, pa);
    const racers = bots.slice();
    racers.splice(Math.floor(racers.length / 2), 0, player); // player in a middle lane

    S = {
      sub: cfg.sub, difficulty: cfg.difficulty, mode: cfg.mode, setting: cfg.setting, cfg,
      levelFor, avgExp, pace, F: Math.max(4, FINISH_FACTOR * expectedQ),
      player, bots, racers, recent: [], log: [], input: '', q: null,
      accepting: false, over: false, t0: 0, place: 0, lastBeep: null, bestCombo: 0, levelUps: 0
    };

    const screen = $('screen-race');
    screen.classList.toggle('practice', cfg.mode === 'practice');
    $('timerLabel').textContent = cfg.mode === 'timed' ? 'Time left' : 'Time';
    $('timerValue').textContent = cfg.mode === 'timed' ? fmtTime(cfg.setting * 1000) : '0:00';
    $('timerValue').parentElement.classList.remove('hurry');
    $('qCountValue').textContent = cfg.mode === 'count' ? `0/${cfg.setting}` : '0';
    $('correctValue').textContent = '0';
    $('placeValue').textContent = '–';
    $('qtext').textContent = 'Get ready…';
    $('qtext').classList.remove('long');
    $('answerBox').textContent = '';
    $('feedback').innerHTML = '';
    $('qcard').className = 'qcard';
    $('levelChip').innerHTML = '';
    $('numpad').classList.remove('show-r');
    $('raceBanner').className = 'race-banner';
    $('track').classList.remove('moving');

    if (cfg.mode !== 'practice') {
      buildTrack();
      racers.forEach((r) => { r.disp = S.geo.start; r.el.style.transform = `translateX(${r.disp}px)`; r.el.classList.add('ready'); });
    } else {
      $('lanes').innerHTML = '';
    }

    window.Sound.setMusicMode('race');

    countdown(() => {
      S.t0 = performance.now();
      lastFrame = performance.now();
      if (cfg.mode !== 'practice') {
        $('track').classList.add('moving');
        racers.forEach((r) => { r.el.classList.remove('ready'); r.el.classList.add('launch'); });
        later(() => racers.forEach((r) => r.el && r.el.classList.remove('launch')), 900);
        window.Sound.engineStart();
        window.Starfield.setSpeed(2.5);
        for (const b of bots) {
          b.pendingTime = botAnswerTime(b);
          b.nextAt = rand(300, 900) + b.pendingTime; // reaction time + first answer
        }
      }
      nextQuestion();
      rafId = requestAnimationFrame(tick);
    });
  }

  function endRace() {
    if (window.Scratch) window.Scratch.hide();
    if (!S || S.over) return;
    const now = performance.now() - S.t0;
    S.over = true;
    S.accepting = false;
    clearAll();
    window.Sound.engineStop();
    window.Starfield.setSpeed(0.15);
    $('track').classList.remove('moving');
    if (S.mode !== 'practice') render(1000);

    const p = S.player;
    const order = S.mode === 'practice' ? [p] : ranking();
    const position = order.indexOf(p) + 1;
    const times = S.log.map((l) => l.time);
    // Timed races last exactly the chosen time; question races stop the clock at the final answer.
    // Crossing the finish line stops the clock; otherwise timed races last the chosen time and
    // question races stop the clock at the final answer.
    const finishedAt = S.mode !== 'practice' ? p.finishedAt : null;
    const duration = finishedAt != null ? finishedAt : S.mode === 'timed' ? S.setting * 1000 : (S.mode === 'count' && S.lastSubmit ? S.lastSubmit : now);
    const result = {
      cfg: S.cfg,
      position,
      racers: order.map((r) => ({ name: r.name, rocket: r.rocket, isPlayer: r.isPlayer, finished: r.finishedAt != null, dist: r.dist })),
      finished: finishedAt != null,
      attempted: p.answered,
      correct: p.correct,
      incorrect: p.answered - p.correct,
      accuracy: p.answered ? p.correct / p.answered : 0,
      duration,
      avgTime: times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0,
      bestCombo: S.bestCombo,
      levelUps: S.levelUps,
      log: S.log,
      crossedFinish: p.finishedAt != null
    };
    const done = hooks.onEnd;
    later(() => done && done(result), S.mode === 'practice' ? 0 : 900);
  }

  function abort() {
    if (window.Scratch) window.Scratch.hide();
    if (!S) return;
    // Save any AUTO learning that happened before quitting.
    S.over = true;
    clearAll();
    window.Sound.engineStop();
    window.Starfield.setSpeed(0.15);
    $('countdown').classList.remove('show');
    window.Store.save();
    S = null;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function handleKey(e) {
    if (!S || S.over) return false;
    const k = e.key;
    if (/^[0-9]$/.test(k)) press(k);
    else if (k === 'Backspace') press('back');
    else if (k === 'Enter' || k === '=') press('enter');
    else if (k === 'Delete' || k === 'Escape' || k === 'c' || k === 'C') press('clear');
    else if (k === 'r' || k === 'R' || k === ' ') press('R');
    else return false;
    // visual feedback on the matching on-screen key
    const map = { Backspace: 'back', Enter: 'enter', '=': 'enter', Delete: 'clear', Escape: 'clear', c: 'clear', C: 'clear', r: 'R', R: 'R', ' ': 'R' };
    const btn = document.querySelector(`#numpad [data-key="${map[k] || k}"]`);
    if (btn) { btn.classList.add('pressed'); setTimeout(() => btn.classList.remove('pressed'), 120); }
    return true;
  }

  window.addEventListener('resize', () => { if (S && S.mode !== 'practice') measure(); });

  window.Race = {
    start, abort, press, handleKey,
    end: endRace,
    active() { return !!(S && !S.over); },
    isPractice() { return !!(S && S.mode === 'practice'); },
    ordinal, escapeHtml
  };
})();
