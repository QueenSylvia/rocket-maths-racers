/* App glue: navigation, mission setup, rewards, modal/toast/confetti helpers and settings. */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const D = () => window.Store.data;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  let current = 'menu';
  let setup = null;       // current mission setup
  let lastCfg = null;     // last race configuration (for "Race again")

  // ---------------- Navigation ----------------
  function show(name) {
    // Leaving the garage while trying things on: buy them all or discard first.
    if (current === 'garage' && name !== 'garage' && window.Store.account() &&
        window.Screens.leaveGarage(() => show(name))) return;
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === 'screen-' + name));
    current = name;
    window.scrollTo(0, 0);
    if (name !== 'race') window.Sound.setMusicMode('menu');
    // The date may have changed since the game was opened (e.g. it stayed open past midnight).
    if (window.Store.account()) window.Store.refreshStreak();
    const S = window.Screens;
    if (name === 'login') window.Login.render();
    if (name === 'menu') S.renderMenu();
    if (name === 'garage') S.renderGarage();
    if (name === 'streak') S.renderStreak();
    if (name === 'stats') S.renderStats();
    if (name === 'settings') S.renderSettings();
    if (name === 'quests') S.renderQuests();
    // A Streak Shield was used up while away
    const D0 = window.Store.account() && window.Store.data;
    if (D0 && D0.shieldUsed && !D0.shieldUsed.told) {
      D0.shieldUsed.told = true;
      window.Store.save();
      setTimeout(() => toast(`🛡️ A Streak Shield saved your ${D0.streak.current}-day streak!`), 600);
    }
  }

  // ---------------- Modal / toast / confetti ----------------
  let modalOpen = false;
  function modal({ title, html, buttons }) {
    $('modalTitle').textContent = title;
    $('modalBody').innerHTML = html || '';
    const wrap = $('modalButtons');
    wrap.innerHTML = '';
    (buttons || [{ label: 'OK', cls: 'btn-green' }]).forEach((b) => {
      const btn = document.createElement('button');
      btn.className = 'btn-small ' + (b.cls || 'btn-blue');
      btn.textContent = b.label;
      if (b.disabled) { btn.disabled = true; btn.classList.add('btn-disabled'); }
      btn.addEventListener('click', () => {
        if (b.keepOpen !== true) closeModal();
        if (b.action) b.action();
      });
      wrap.appendChild(btn);
    });
    $('modal').hidden = false;
    modalOpen = true;
    const focusable = $('modalBody').querySelector('input') || wrap.lastElementChild;
    if (focusable) setTimeout(() => focusable.focus(), 50);
  }
  function closeModal() { $('modal').hidden = true; modalOpen = false; }

  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = msg;
    $('toasts').appendChild(t);
    setTimeout(() => t.classList.add('out'), 2600);
    setTimeout(() => t.remove(), 3100);
  }

  function confetti(n) {
    if (!D().settings.animations) return;
    const layer = $('confetti');
    const colours = ['#ff4d4d', '#ffd23f', '#7ed957', '#3fa9ff', '#9b5de5', '#ff70a6', '#ffffff'];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('i');
      c.style.left = Math.random() * 100 + 'vw';
      c.style.background = colours[i % colours.length];
      c.style.animationDuration = 1.6 + Math.random() * 1.6 + 's';
      c.style.animationDelay = Math.random() * 0.4 + 's';
      c.style.setProperty('--drift', (Math.random() * 200 - 100) + 'px');
      c.style.setProperty('--spin', (Math.random() * 1080 - 540) + 'deg');
      if (Math.random() < 0.3) c.style.borderRadius = '50%';
      layer.appendChild(c);
      setTimeout(() => c.remove(), 3800);
    }
  }

  // ---------------- Name ----------------
  function askName(first) {
    modal({
      title: first ? '👋 Welcome, space racer!' : '✏️ Change your name',
      html: `<p>${first ? 'What should we call you on the race track?' : 'Type your new racer name.'}</p>` +
        `<input type="text" id="modalName" maxlength="16" placeholder="Your name" value="${window.Race.escapeHtml(D().name)}" autocomplete="off">` +
        (first ? '<p class="small-note">Your progress is saved on this device only — no account needed!</p>' : ''),
      buttons: [{ label: first ? "Let's go! 🚀" : 'Save', cls: 'btn-green', action: () => saveName($('modalName').value) }]
    });
    const inp = $('modalName');
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { saveName(inp.value); closeModal(); }
    });
  }

  function saveName(v) {
    const name = String(v || '').replace(/[<>]/g, '').trim().slice(0, 16) || 'Space Cadet';
    D().name = name;
    window.Store.save();
    window.Screens.renderMenu();
    if (current === 'settings') window.Screens.renderSettings();
  }

  // ---------------- Mission setup ----------------
  function openSetup(practice, focusDifficulty) {
    const last = D().lastSetup;
    setup = Object.assign({}, last, { practice });
    $('setupTitle').textContent = practice ? '🧮 Maths Practice' : '🚀 Choose your mission';
    $('modeStep').style.display = practice ? 'none' : '';
    $('launchBtn').textContent = practice ? '🧮 Start Practice' : '🚀 Launch!';
    renderSetup();
    show('setup');
    if (focusDifficulty) {
      setTimeout(() => $('difficultyStep').scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
      const d = $('diffGrid');
      d.classList.remove('glow'); void d.offsetWidth; d.classList.add('glow');
    }
  }

  function renderSetup() {
    const Q = window.Questions;
    $('catTabs').innerHTML = Q.GROUPS.map((g) =>
      `<button role="tab" class="cat-tab ${g.id === setup.group ? 'active' : ''}" data-group="${g.id}" style="--c:${g.colour}">` +
      `<span class="cat-icon">${g.icon}</span><span>${g.name}</span></button>`).join('');
    const group = Q.GROUPS.find((g) => g.id === setup.group) || Q.GROUPS[0];
    if (!group.subs.some((s) => s.id === setup.sub)) setup.sub = group.subs[0].id;
    $('subGrid').innerHTML = group.subs.map((s) => {
      let lvl = '';
      if (setup.difficulty === 'auto') {
        const lab = window.Adaptive.label(window.Adaptive.levelForSub(s.id));
        lvl = `<span class="sub-level" style="--lc:${lab.colour}">${lab.icon} ${lab.name}</span>`;
      }
      const ms = !setup.practice && window.Mastery ? window.Mastery.status(D(), s.id, setup.difficulty) : null;
      if (ms && ms.mastered) {
        lvl += ms.review
          ? '<span class="sub-mastered review" title="You haven\'t raced this for a while, so this race gives full stars">🔁 Review: full ⭐</span>'
          : '<span class="sub-mastered" title="You\'re at your best here (level ' + ms.masteredLevel + '), so each race in a row gives fewer stars (at least ' + window.Mastery.MIN_STARS + '). Come back after a few days for full stars, or try something harder!">👑 Mastered · ⭐ ' + Math.round(ms.share * 100) + '%</span>';
      }
      return `<button class="sub-card ${s.id === setup.sub ? 'active' : ''}" data-sub="${s.id}" style="--c:${group.colour}">` +
        `<span class="sub-name">${s.name}</span><span class="sub-example">${s.example}</span>${lvl}</button>`;
    }).join('');
    document.querySelectorAll('.diff-btn').forEach((b) => b.classList.toggle('active', b.dataset.diff === setup.difficulty));
    document.querySelectorAll('.mode-btn').forEach((b) =>
      b.classList.toggle('active', b.dataset.mode === setup.mode && Number(b.dataset.setting) === Number(setup.setting)));
    $('autoNote').innerHTML = setup.difficulty === 'auto'
      ? '✨ AUTO watches how accurately and steadily you answer, and slowly makes questions trickier as you master each skill. It remembers your level for every skill!'
      : '';
  }

  function launch() {
    const d = D();
    d.lastSetup = { group: setup.group, sub: setup.sub, difficulty: setup.difficulty, mode: setup.mode, setting: setup.setting };
    window.Store.save();
    const cfg = setup.practice
      ? { sub: setup.sub, difficulty: setup.difficulty, mode: 'practice', setting: 0 }
      : { sub: setup.sub, difficulty: setup.difficulty, mode: setup.mode, setting: Number(setup.setting) };
    startRace(cfg);
  }

  function startRace(cfg) {
    lastCfg = cfg;
    show('race');
    window.Race.start(cfg, { onEnd: finishRace });
  }

  // ---------------- Rewards & saving ----------------
  function speedFactor(t, e) { return clamp((1.5 * e - t) / (1.1 * e), 0, 1); }

  function processResult(r) {
    const d = D();
    const practice = r.cfg.mode === 'practice';
    const breakdown = [];
    let points = 0;
    const add = (label, n) => { if (n > 0) { breakdown.push([label, n]); points += n; } };

    // --- statistics ---
    const totalTime = r.log.reduce((s, l) => s + l.time, 0);
    d.totals.questions += r.attempted;
    d.totals.correct += r.correct;
    d.totals.time += totalTime;
    const cs = d.catStats[r.cfg.sub] || (d.catStats[r.cfg.sub] = { attempted: 0, correct: 0, time: 0, sessions: 0 });
    cs.attempted += r.attempted; cs.correct += r.correct; cs.time += totalTime; cs.sessions += 1;

    // --- points ---
    const perCorrect = practice ? 5 : 10;
    add(`${r.correct} correct answer${r.correct === 1 ? '' : 's'}`, r.correct * perCorrect);
    if (!practice) {
      const speedPts = r.log.filter((l) => l.correct).reduce((s, l) => s + Math.round(5 * speedFactor(l.time, l.expected)), 0);
      add('Speed bonus ⚡', speedPts);
      add(`${window.Race.ordinal(r.position)} place 🏁`, [60, 40, 25, 15, 10, 10][r.position - 1] || 10);
    }
    if (r.attempted >= 5 && r.accuracy === 1) add('Perfect accuracy 🎯', 40);
    else if (r.attempted >= 5 && r.accuracy >= 0.9) add('Super accuracy 🎯', 25);
    if (r.bestCombo >= 5) add(`${r.bestCombo} in a row 🔥`, Math.min(30, r.bestCombo * 2));
    if (r.levelUps) add('AUTO level up ⬆️', 15 * r.levelUps);

    // --- personal bests ---
    const pbs = [];
    if (!practice && r.attempted > 0) {
      const key = `${r.cfg.mode}|${r.cfg.setting}|${r.cfg.sub}|${r.cfg.difficulty}`;
      const prev = d.bests[key];
      const b = prev ? Object.assign({}, prev) : {};
      if (r.cfg.mode === 'timed') {
        const isNew = !prev || r.correct > (prev.correct || 0);
        pbs.push({ label: 'Most correct', value: r.correct, prev: prev ? prev.correct : null, isNew });
        if (isNew) b.correct = r.correct;
        if (r.finished) {
          const tNew = !prev || !prev.time || r.duration < prev.time;
          pbs.push({ label: 'Fastest finish', value: window.Screens.fmtDuration(r.duration), prev: prev && prev.time ? window.Screens.fmtDuration(prev.time) : null, isNew: tNew });
          if (tNew) b.time = r.duration;
        }
      } else {
        if (r.finished) {
          const isNew = !prev || !prev.time || r.duration < prev.time;
          pbs.push({ label: 'Fastest finish', value: window.Screens.fmtDuration(r.duration), prev: prev && prev.time ? window.Screens.fmtDuration(prev.time) : null, isNew });
          if (isNew) b.time = r.duration;
        }
        const cNew = !prev || r.correct > (prev.correct || 0);
        pbs.push({ label: 'Most correct', value: r.correct, prev: prev ? prev.correct : null, isNew: cNew });
        if (cNew) b.correct = r.correct;
      }
      const aNew = !prev || r.accuracy > (prev.accuracy || 0);
      pbs.push({ label: 'Best accuracy', value: Math.round(r.accuracy * 100) + '%', prev: prev ? Math.round((prev.accuracy || 0) * 100) + '%' : null, isNew: aNew });
      if (aNew) b.accuracy = r.accuracy;
      const pNew = !prev || r.position < (prev.position || 99);
      pbs.push({ label: 'Best place', value: window.Race.ordinal(r.position), prev: prev && prev.position ? window.Race.ordinal(prev.position) : null, isNew: pNew });
      if (pNew) b.position = r.position;
      b.at = Date.now();
      d.bests[key] = b;
      if (prev && pbs.some((p) => p.isNew)) add('Personal best 🌟', 20);
    }

    // --- race totals ---
    if (practice) {
      d.totals.practice += 1;
    } else {
      d.totals.races += 1;
      if (r.position === 1) d.totals.wins += 1;
      d.totals.bestPosition = d.totals.bestPosition ? Math.min(d.totals.bestPosition, r.position) : r.position;
    }

    // --- mastered skill: fewer race stars, unless it's a review after a few days away ---
    let mastery = null;
    if (!practice && r.attempted > 0 && window.Mastery) {
      mastery = window.Mastery.status(d, r.cfg.sub, r.cfg.difficulty);
      if (mastery.mastered && !mastery.review && points > 0) {
        const cut = points - window.Mastery.keptStars(points, mastery.repeats);
        if (cut > 0) breakdown.push([`👑 Mastered skill (${Math.round(mastery.share * 100)}% stars, at least ${window.Mastery.MIN_STARS}). Try something harder for full stars!`, -cut]);
        points -= cut;
      } else if (mastery.review) {
        breakdown.push(['🔁 Review race: full stars for coming back!', 0]);
      }
    }

    // --- streak (a completed race with at least 3 questions answered) ---
    let streak = null;
    const newUnlocks = [];
    if (!practice && r.attempted >= 3) {
      streak = window.Store.recordStreakDay();
      for (const days of streak.newMilestones) {
        const m = window.Catalog.milestones.find((x) => x.days === days);
        add(`${m.title} reward 🔥`, m.bonus);
        if (m.crystals) { d.crystals = (d.crystals || 0) + m.crystals; d.crystalsEarned = (d.crystalsEarned || 0) + m.crystals; newUnlocks.push(`💠 ${m.crystals} Cosmic Crystal${m.crystals > 1 ? 's' : ''}`); }
        if (m.shields) { d.shields = (d.shields || 0) + m.shields; newUnlocks.push('🛡️ Streak Shield (it can go over your limit!)'); } // earned shields can go past the shop limit
        for (const [slot, id] of m.rewards) {
          if (!d.unlocked[slot].includes(id)) {
            d.unlocked[slot].push(id);
            newUnlocks.push(window.Catalog.get(slot, id).name);
          }
        }
      }
    } else if (!practice) {
      streak = { increased: false, current: d.streak.current, newMilestones: [] };
    }

    d.points += points;
    d.pointsEarned += points;

    // --- daily quests (rewards are added straight to the balance) ---
    const quests = window.Quests.record(r, points, { pb: pbs.some((x) => x.isNew && x.prev != null) });
    quests.completed.forEach((q) => breakdown.push([`📋 Quest: ${window.Quests.text(q)}`, window.Quests.QUEST_POINTS]));
    if (quests.allDone) breakdown.push(['🎉 All daily quests done!', window.Quests.ALL_DONE_POINTS]);
    points += quests.points;

    d.history.push({
      at: Date.now(), day: window.Store.todayStr(), sub: r.cfg.sub, difficulty: r.cfg.difficulty,
      mode: r.cfg.mode, setting: r.cfg.setting, attempted: r.attempted, correct: r.correct,
      acc: r.accuracy, avgTime: r.avgTime, duration: r.duration, position: practice ? null : r.position, points: points - quests.points,
      bestCombo: r.bestCombo || 0,
      level: window.Mastery ? window.Mastery.raceLevel(r) : null, // difficulty level the questions were asked at
      mastered: !!(mastery && mastery.mastered && !mastery.review) // gave fewer stars because the skill is mastered
    });
    if (d.history.length > 100) d.history.splice(0, d.history.length - 100);
    window.Store.save();

    return { points, breakdown, pbs, streak, newUnlocks, quests, mastery };
  }

  function finishRace(r) {
    const reward = processResult(r);
    window.Screens.renderResults(r, reward);
    show('results');
    if (r.cfg.mode !== 'practice') {
      if (r.position === 1) { window.Sound.play('win'); confetti(120); }
      else if (r.position <= 3) { window.Sound.play('finish'); confetti(50); }
      else window.Sound.play('finish');
    }
    if (reward.quests && reward.quests.allDone) {
      setTimeout(() => {
        window.Sound.play('unlock');
        confetti(160);
        modal({
          title: '🎉 All daily quests done!',
          html: `<div class="reward-burst">💠</div><p>You earned <b>+${window.Quests.ALL_DONE_POINTS} ⭐</b> and a <b>Cosmic Crystal 💠</b>!</p><p>You now have <b>💠 ${D().crystals}</b>. Spend crystals on Cosmic items and Streak Shields.</p>`,
          buttons: [{ label: 'See the shop 💠', cls: 'btn-blue', action: () => show('quests') }, { label: 'Awesome!', cls: 'btn-green' }]
        });
      }, reward.newUnlocks.length ? 4000 : 1400);
    } else if (reward.quests && reward.quests.completed.length) {
      setTimeout(() => {
        window.Sound.play('levelUp');
        reward.quests.completed.forEach((q) => toast(`📋 Quest complete! ${window.Quests.text(q)} · +${window.Quests.QUEST_POINTS} ⭐`));
      }, 900);
    }
    if (reward.newUnlocks.length) {
      setTimeout(() => {
        window.Sound.play('unlock');
        confetti(100);
        modal({
          title: '🎁 Streak reward unlocked!',
          html: `<div class="reward-burst">🔥</div><p>Amazing! Your daily streak unlocked:</p><ul class="unlock-list">${reward.newUnlocks.map((n) => `<li>✨ ${n}</li>`).join('')}</ul><p>Find them in the Rocket Garage!</p>`,
          buttons: [{ label: 'Go to Garage 🛠️', cls: 'btn-blue', action: () => show('garage') }, { label: 'Awesome!', cls: 'btn-green' }]
        });
      }, 1400);
    }
  }

  // ---------------- Settings ----------------
  function applySettings() {
    const st = D().settings;
    window.Sound.configure(st);
    document.body.classList.toggle('no-anim', !st.animations);
    window.Starfield.setEnabled(st.animations);
  }

  function bindSettings() {
    const st = () => D().settings;
    const save = () => { window.Store.save(); applySettings(); };
    $('sfxOn').addEventListener('change', (e) => { st().sfxOn = e.target.checked; save(); window.Sound.play('click'); });
    $('musicOn').addEventListener('change', (e) => {
      st().musicOn = e.target.checked; save();
      if (e.target.checked) window.Sound.startMusic();
    });
    $('sfxVol').addEventListener('input', (e) => { st().sfxVol = e.target.value / 100; save(); });
    $('sfxVol').addEventListener('change', () => window.Sound.play('correct'));
    $('musicVol').addEventListener('input', (e) => { st().musicVol = e.target.value / 100; save(); });
    $('animOn').addEventListener('change', (e) => { st().animations = e.target.checked; save(); });
    $('autoWorkOn').addEventListener('change', (e) => { st().autoWorking = e.target.checked; save(); });
    $('nameInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { saveName(e.target.value); toast('✔ Name saved!'); } });
  }

  function confirmReset() {
    modal({
      title: '⚠️ Reset all progress?',
      html: '<p>This will delete your points, unlocked rocket parts, streaks, stats, personal bests and AUTO levels <b>on this device</b>.</p><p>This cannot be undone.</p>',
      buttons: [
        { label: 'Keep my progress', cls: 'btn-green' },
        { label: 'Yes, reset', cls: 'btn-red', action: () => setTimeout(() => modal({
          title: 'Are you really sure?',
          html: '<p>Everything will start again from zero. 🚀</p>',
          buttons: [
            { label: 'No, go back', cls: 'btn-green' },
            { label: 'Reset everything', cls: 'btn-red', action: () => {
              window.Store.reset();
              applySettings();
              toast('Progress reset. Fresh start!');
              show('menu');
            } }
          ]
        }), 50) }
      ]
    });
  }

  // ---------------- Events ----------------
  function onClick(e) {
    const t = e.target.closest('button, [data-goto], [data-action]');
    if (!t) return;

    if (t.dataset.goto) {
      window.Sound.play('click');
      show(t.dataset.goto);
      return;
    }
    if (t.dataset.key) return; // number pad keys respond on touch-down (see bindNumpad)
    if (t.dataset.group) { setup.group = t.dataset.group; setup.sub = null; window.Sound.play('click'); renderSetup(); return; }
    if (t.dataset.sub) { setup.sub = t.dataset.sub; window.Sound.play('click'); renderSetup(); return; }
    if (t.dataset.diff) { setup.difficulty = t.dataset.diff; window.Sound.play('click'); renderSetup(); return; }
    if (t.dataset.mode) { setup.mode = t.dataset.mode; setup.setting = Number(t.dataset.setting); window.Sound.play('click'); renderSetup(); return; }
    if (t.dataset.slot) { window.Sound.play('click'); window.Screens.renderGarage(t.dataset.slot); return; }
    if (t.dataset.item) { window.Screens.garageClick(t.dataset.item); return; }
    if (t.dataset.bundle) { window.Sound.play('click'); window.Screens.openBundle(t.dataset.bundle); return; }

    if (window.Login.handleClick(t)) return;

    switch (t.dataset.action) {
      case 'star': window.Screens.toggleStar(t.dataset.star); break;
      case 'buy-perk': window.Screens.buyPerk(t.dataset.perk); break;
      case 'quest-help': window.Sound.play('click'); window.Screens.questHelp(Number(t.dataset.idx)); break;
      case 'cosmic-item': window.Sound.play('click'); window.Screens.openCosmic(t.dataset.cslot, t.dataset.cid); break;
      case 'custom-pic': $('customPicFile').click(); break;
      case 'custom-use': window.Screens.useCustomDriver(Number(t.dataset.idx)); break;
      case 'custom-del': window.Screens.deleteCustomDriver(Number(t.dataset.idx)); break;
      case 'custom-new': window.Sound.play('click'); window.Screens.newCustomDriver(); break;
      case 'custom-emoji': {
        // Only real emoji (e.g. 🦖, 👩‍🚀, 🇬🇧) are accepted
        const m = ($('customEmoji').value || '').match(/(\p{Extended_Pictographic}|\p{Regional_Indicator}{2})[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f]*/u);
        const v = m ? m[0].slice(0, 12) : '';
        if (!v) { toast('Type an emoji first, like 🦖'); break; }
        window.Screens.setCustomDriver({ emoji: v });
        break;
      }
      case 'bundle-buy': window.Screens.bundleBuy(t.dataset.bundleId, t.dataset.bslot, t.dataset.bid); break;
      case 'tryon-buy': window.Screens.tryOnPrompt(); break;
      case 'tryon-discard': window.Sound.play('click'); window.Screens.discardTryOn(); break;
      case 'goal': window.Screens.openGoal(t.dataset.star); break;
      case 'logout': window.Sound.play('click'); window.Login.logout(); break;
      case 'change-pw': window.Login.changePassword(); break;
      case 'export-save': exportSave(); break;
      case 'import-save': $('importFile').click(); break;
      case 'play': window.Sound.play('click'); openSetup(false); break;
      case 'practice': window.Sound.play('click'); openSetup(true); break;
      case 'launch': window.Sound.play('click'); launch(); break;
      case 'edit-name': window.Sound.play('click'); askName(false); break;
      case 'save-name': saveName($('nameInput').value); toast('✔ Name saved!'); break;
      case 'quit-race':
        modal({
          title: window.Race.isPractice() ? 'Leave practice?' : 'Leave the race?',
          html: '<p>Your answers so far won\'t count towards this race\'s results.</p>',
          buttons: [
            { label: 'Keep racing', cls: 'btn-green' },
            { label: 'Leave', cls: 'btn-red', action: () => { window.Race.abort(); show('menu'); } }
          ]
        });
        break;
      case 'end-practice': window.Race.end(); break;
      case 'race-again': if (lastCfg) startRace(lastCfg); break;
      case 'change-difficulty': openSetup(lastCfg && lastCfg.mode === 'practice', true); break;
      case 'cal-prev': window.Screens.moveCalendar(-1); break;
      case 'cal-next': window.Screens.moveCalendar(1); break;
      case 'reset-progress': confirmReset(); break;
      default: break;
    }
  }

  function onKey(e) {
    if (modalOpen) {
      if (e.key === 'Escape') closeModal();
      return;
    }
    if (current === 'race' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (window.Race.handleKey(e)) e.preventDefault();
    }
  }

  // Audio can only start after the first tap/click.
  function firstGesture() {
    if (window.Sound.unlock()) {
      applySettings();
      window.Sound.startMusic(current === 'race' ? 'race' : 'menu');
    }
    window.removeEventListener('pointerdown', firstGesture);
    window.removeEventListener('keydown', firstGesture);
  }

  function exportSave() {
    const blob = new Blob([window.Store.exportJSON()], { type: 'application/json' });
    const a = document.createElement('a');
    const who = (D().name || 'player').replace(/[^A-Za-z0-9_-]+/g, '-');
    a.href = URL.createObjectURL(blob);
    a.download = `rocket-maths-${who}-${window.Store.todayStr()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('⬇️ Backup downloaded!');
  }

  function importSave(file) {
    const reader = new FileReader();
    reader.onload = () => {
      modal({
        title: 'Load this backup?',
        html: '<p>This replaces the progress in <b>this account</b> with the progress in the file.</p>',
        buttons: [
          { label: 'Cancel', cls: 'btn-grey' },
          { label: 'Load backup', cls: 'btn-green', action: () => {
            try {
              window.Store.importJSON(String(reader.result));
              applySettings();
              toast('✔ Backup loaded!');
              show('settings');
            } catch (e) { toast('⚠️ ' + e.message); }
          } }
        ]
      });
    };
    reader.readAsText(file);
  }

  /**
   * Number pad: keys react the moment a finger or mouse touches them (not on release), so quick
   * taps are never lost. A tap in the small gap between keys goes to the nearest key.
   */
  function bindNumpad() {
    const pad = $('numpad');
    pad.querySelectorAll('button').forEach((b) => { b.tabIndex = -1; });
    pad.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault(); // keep focus where it is and stop the browser treating it as a scroll/zoom
      let btn = e.target.closest('button[data-key]');
      if (!btn) {
        let best = null, bestD = Infinity;
        pad.querySelectorAll('button[data-key]').forEach((b) => {
          if (!b.offsetParent) return; // hidden (e.g. the R key)
          const r = b.getBoundingClientRect();
          const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
          const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
          const d = Math.hypot(dx, dy);
          if (d < bestD) { bestD = d; best = b; }
        });
        if (!best || bestD > 16) return;
        btn = best;
      }
      btn.classList.add('pressed');
      setTimeout(() => btn.classList.remove('pressed'), 110);
      window.Race.press(btn.dataset.key);
    });
    // Stop long-press menus and double-tap zoom on the pad.
    pad.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  function init() {
    applySettings();
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', firstGesture);
    window.addEventListener('keydown', firstGesture);
    $('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
    bindSettings();
    if (window.Scratch) window.Scratch.init();
    // Keep keyboard focus off the number pad so Enter/Space never double-trigger a key.
    bindNumpad();
    $('importFile').addEventListener('change', (e) => { if (e.target.files[0]) importSave(e.target.files[0]); e.target.value = ''; });
    // "My Own Driver" picture: shrink to a small square so it fits easily in the save.
    $('customPicFile').addEventListener('change', (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file || !/^image\//.test(file.type)) return;
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const size = 96;
        const c = document.createElement('canvas');
        c.width = c.height = size;
        const side = Math.min(img.width, img.height);
        c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
        URL.revokeObjectURL(url);
        window.Screens.setCustomDriver({ img: c.toDataURL('image/jpeg', 0.85) });
      };
      img.onerror = () => { URL.revokeObjectURL(url); toast('Sorry, that picture could not be opened.'); };
      img.src = url;
    });
    // Ask the browser to keep our saved data even when the device is low on space.
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* ignore */ }
    // Save when the page is hidden or closed, and refresh the streak when it comes back (e.g. the next day).
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && current !== 'race' && window.checkForUpdate) window.checkForUpdate();
      if (!window.Store.account()) return;
      if (document.hidden) window.Store.save();
      else { window.Store.refreshStreak(); if (current === 'menu' || current === 'streak') show(current); }
    });
    window.addEventListener('pagehide', () => window.Store.save());
    window.Login.start();
  }

  window.App = { show, modal, closeModal, toast, confetti, applySettings };
  document.addEventListener('DOMContentLoaded', init);
})();
