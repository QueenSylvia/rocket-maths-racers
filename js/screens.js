/* Renderers for the menu, results, garage, streak, stats and settings screens. */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const esc = (s) => window.Race.escapeHtml(s);
  const D = () => window.Store.data;
  const secs = (ms) => (ms / 1000).toFixed(1) + 's';
  const fmtDuration = (ms) => {
    const t = Math.round(ms / 1000);
    return t >= 60 ? `${Math.floor(t / 60)}m ${t % 60}s` : `${t}s`;
  };
  const pct = (x) => Math.round(x * 100) + '%';

  // ---------------- MENU ----------------
  function renderMenu() {
    const d = D();
    $('menuRocket').innerHTML = window.RocketArt.render(d.rocket);
    $('menuName').textContent = (d.name || 'Space Cadet') + ' ✏️';
    const s = d.streak.current;
    $('menuStreak').textContent = `🔥 ${s} day streak` + (window.Store.playedToday() ? ' ✔' : '');
    $('menuPoints').textContent = `⭐ ${d.points} points`;
    const g = goals()[0];
    $('menuGoal').innerHTML = g ? goalPill(g) : '';
    $('menuGoal').hidden = !g;
  }

  // ---------------- GOALS (starred garage items) ----------------
  const MAX_GOALS = 6;

  /** Progress towards each starred item, in the order they were starred. */
  function goals() {
    const d = D();
    const C = window.Catalog;
    return (d.wishlist || []).map((w) => {
      const [slot, id] = w.split(':');
      const item = C.slots[slot] && C.slots[slot].find((i) => i.id === id);
      if (!item || d.unlocked[slot].includes(id)) return null;
      const streak = !!item.streak;
      const have = streak ? d.streak.longest : d.points;
      const need = streak ? item.streak : item.cost;
      return { key: w, slot, item, have: Math.min(have, need), need, ready: !streak && d.points >= item.cost, streak, pct: Math.min(100, (have / need) * 100) };
    }).filter(Boolean);
  }

  function goalText(g) {
    if (g.ready) return '🎉 Ready to unlock!';
    if (g.streak) return `🔥 ${g.have} / ${g.need}-day streak`;
    return `⭐ ${g.have.toLocaleString()} / ${g.need.toLocaleString()} · ${(g.need - g.have).toLocaleString()} to go`;
  }

  function goalPill(g) {
    return `<button class="goal-pill ${g.ready ? 'ready' : ''}" data-goto="garage">` +
      `<span class="goal-pill-icon">🎯</span><span class="goal-pill-body"><span>Saving for <b>${g.item.name}</b></span>` +
      `<span class="bar"><i style="width:${g.pct}%"></i></span><small>${goalText(g)}</small></span></button>`;
  }

  function goalCard(g) {
    const d = D();
    const C = window.Catalog;
    const tier = C.tierOf(g.item);
    const r = Object.assign({}, d.rocket, { [g.slot]: g.item.id });
    return `<div class="goal-card tier-${tier.id} ${g.ready ? 'ready' : ''}" data-action="goal" data-star="${g.key}" role="button" tabindex="0">` +
      `<div class="goal-rocket">${window.RocketArt.render(r, { flame: false, trail: g.slot === 'trail' })}</div>` +
      `<div class="goal-info"><span class="goal-label"><span class="tier-tag tier-${tier.id}">${tier.name}</span> ${C.slotNames[g.slot]}</span>` +
      `<b>${g.item.name}</b><span class="bar"><i style="width:${g.pct}%"></i></span><small>${goalText(g)}</small></div>` +
      `<span class="star-btn on" data-action="star" data-star="${g.key}" title="Remove goal">★</span></div>`;
  }

  function toggleStar(key) {
    const d = D();
    const list = d.wishlist || (d.wishlist = []);
    const i = list.indexOf(key);
    if (i >= 0) {
      list.splice(i, 1);
      window.App.toast('☆ Goal removed');
    } else {
      if (list.length >= MAX_GOALS) { window.Sound.play('error'); window.App.toast(`You can star up to ${MAX_GOALS} goals. Remove one first!`); return; }
      list.push(key);
      const [slot, id] = key.split(':');
      window.Sound.play('levelUp');
      window.App.toast(`⭐ ${window.Catalog.get(slot, id).name} is now one of your goals!`);
    }
    window.Store.save();
    renderGarage();
  }

  /** Tapping a goal card jumps to its tab and opens it (unlock if affordable). */
  function openGoal(key) {
    const [slot, id] = key.split(':');
    renderGarage(slot);
    garageClick(id);
  }

  // ---------------- RESULTS ----------------
  function renderResults(r, reward) {
    const practice = r.cfg.mode === 'practice';
    const titles = {
      1: '🏆 1st place! You won!',
      2: '🥈 2nd place! Amazing!',
      3: '🥉 3rd place! Great racing!'
    };
    $('resultsTitle').textContent = practice ? '🧮 Practice complete!' :
      (titles[r.position] || `${window.Race.ordinal(r.position)} place — great effort!`);
    let sub = '';
    if (reward.pbs.some((p) => p.isNew && p.prev != null)) sub = '🌟 You beat your own record! That\'s the best kind of win.';
    else if (r.accuracy >= 0.9 && r.attempted >= 5) sub = '🎯 Super accurate — brilliant maths!';
    else if (r.accuracy >= 0.7) sub = '💪 Solid work! Every race makes your brain stronger.';
    else sub = '🌱 Keep practising — you\'re learning with every question!';
    if (r.levelUps) sub += ` ⬆️ You levelled up ${r.levelUps}× this ${practice ? 'session' : 'race'}!`;
    $('resultsSub').textContent = sub;

    // Podium
    const podium = $('podium');
    if (practice) {
      podium.innerHTML = '';
      podium.style.display = 'none';
    } else {
      podium.style.display = '';
      const top = r.racers.slice(0, 3);
      const order = [1, 0, 2].filter((i) => top[i]);
      podium.innerHTML = order.map((i) => {
        const rc = top[i];
        return `<div class="pod pod-${i + 1} ${rc.isPlayer ? 'pod-you' : ''}">` +
          `<div class="pod-rocket">${window.RocketArt.render(rc.rocket, { trail: false })}</div>` +
          `<div class="pod-name">${rc.isPlayer ? '⭐ ' : ''}${esc(rc.name)}</div>` +
          `<div class="pod-block"><span>${i + 1}</span></div></div>`;
      }).join('');
    }

    const cards = [];
    if (!practice) cards.push(['🏁', 'Finishing place', window.Race.ordinal(r.position)]);
    cards.push(['📝', 'Questions attempted', r.attempted]);
    cards.push(['✅', 'Correct', r.correct]);
    cards.push(['🔁', 'To practise', r.incorrect]);
    cards.push(['🎯', 'Accuracy', pct(r.accuracy)]);
    cards.push(['⏱️', practice ? 'Practice time' : 'Race time', fmtDuration(r.duration)]);
    cards.push(['⚡', 'Average answer', r.attempted ? secs(r.avgTime) : '–']);
    cards.push(['⭐', 'Points earned', '+' + reward.points]);
    $('resultsGrid').innerHTML = cards.map((c, i) =>
      `<div class="res-card" style="animation-delay:${i * 60}ms"><span class="res-icon">${c[0]}</span><span class="res-val">${c[2]}</span><span class="res-label">${c[1]}</span></div>`
    ).join('');

    // Personal bests
    const pb = reward.pbs.length ? reward.pbs.map((p) =>
      `<li class="${p.isNew ? 'pb-new' : ''}"><span>${p.label}</span><b>${p.value}</b>` +
      `<small>${p.isNew ? (p.prev != null ? `NEW RECORD! (was ${p.prev})` : 'First record set!') : `Best: ${p.prev}`}</small></li>`
    ).join('') : '<li>Answer a few questions to set your first personal best!</li>';
    $('pbPanel').innerHTML = `<h3 class="panel-title">🏅 Personal bests</h3><ul class="pb-list">${pb}</ul>`;

    // Points
    const rows = reward.breakdown.map((b) => `<li><span>${b[0]}</span><b>+${b[1]}</b></li>`).join('');
    let extra = '';
    if (reward.streak && reward.streak.increased) {
      extra += `<p class="streak-up">🔥 Daily streak: <b>${reward.streak.current} day${reward.streak.current === 1 ? '' : 's'}</b>!</p>`;
    } else if (!practice && reward.streak) {
      extra += `<p class="streak-up muted">🔥 Today's streak is already counted — see you tomorrow!</p>`;
    } else if (practice) {
      extra += `<p class="streak-up muted">Tip: finish a race to count towards your daily streak 🔥</p>`;
    }
    $('pointsPanel').innerHTML = `<h3 class="panel-title">⭐ Points</h3><ul class="points-list">${rows}</ul>` +
      `<div class="points-total">Total: <b id="pointsCount">0</b></div>` + extra +
      `<p class="points-balance">You now have <b>${D().points}</b> points to spend in the garage 🛠️</p>` +
      goals().slice(0, 3).map((g) => `<div class="results-goal ${g.ready ? 'ready' : ''}"><span>🎯 <b>${g.item.name}</b></span>` +
        `<span class="bar"><i style="width:${g.pct}%"></i></span><small>${g.ready ? '🎉 You can unlock it now in the garage!' : goalText(g)}</small></div>`).join('');
    countUp($('pointsCount'), reward.points);

    document.querySelector('[data-action="race-again"]').textContent = practice ? '🔁 Practise Again' : '🔁 Race Again';
  }

  function countUp(el, target) {
    if (!D().settings.animations) { el.textContent = target; return; }
    const start = performance.now(), dur = 900;
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur);
      el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---------------- GARAGE ----------------
  let garageSlot = 'colour';

  function itemStatus(slot, item) {
    const d = D();
    if (d.unlocked[slot].includes(item.id)) return 'owned';
    if (item.streak) return 'streak';
    return 'locked';
  }

  function renderGarage(slot) {
    if (slot) garageSlot = slot;
    const d = D();
    $('garagePoints').textContent = `⭐ ${d.points}`;
    $('garagePreview').innerHTML = window.RocketArt.render(d.rocket);
    const C = window.Catalog;
    $('garageCaption').innerHTML = `<b>${C.get('colour', d.rocket.colour).name}</b> rocket · ` +
      `${C.get('decoration', d.rocket.decoration).name} · driven by <b>${C.get('driver', d.rocket.driver).name}</b> · ${C.get('trail', d.rocket.trail).name}`;
    document.querySelectorAll('#garageTabs button').forEach((b) => b.classList.toggle('active', b.dataset.slot === garageSlot));

    // Tab labels with how many you own
    const tabIcons = { colour: '🎨 Colours', decoration: '✨ Decorations', driver: '👩‍🚀 Drivers', trail: '🌈 Trails' };
    document.querySelectorAll('#garageTabs button').forEach((b) => {
      const all = C.slots[b.dataset.slot];
      b.innerHTML = `${tabIcons[b.dataset.slot]} <small>${d.unlocked[b.dataset.slot].length}/${all.length}</small>`;
    });

    renderGoal();

    // Cheapest first, streak rewards at the end
    const items = C.slots[garageSlot].slice().sort((a, b) => (a.streak ? 1e6 + a.streak : a.cost) - (b.streak ? 1e6 + b.streak : b.cost));
    $('itemGrid').innerHTML = items.map((item) => {
      const st = itemStatus(garageSlot, item);
      const tier = C.tierOf(item);
      const equipped = d.rocket[garageSlot] === item.id;
      const previewRocket = Object.assign({}, d.rocket, { [garageSlot]: item.id });
      let badge;
      if (equipped) badge = '<span class="badge badge-on">Equipped</span>';
      else if (st === 'owned') badge = '<span class="badge badge-own">Tap to use</span>';
      else if (st === 'streak') badge = `<span class="badge badge-streak">🔥 ${item.streak}-day streak</span>`;
      else badge = `<span class="badge ${d.points >= item.cost ? 'badge-buy' : 'badge-lock'}">⭐ ${item.cost.toLocaleString()}</span>`;
      const key = `${garageSlot}:${item.id}`;
      const starred = (d.wishlist || []).includes(key);
      const star = st === 'owned' ? '' :
        `<span class="star-btn ${starred ? 'on' : ''}" data-action="star" data-star="${key}" role="button" aria-label="${starred ? 'Remove from goals' : 'Make this a goal'}" title="${starred ? 'Remove from goals' : 'Make this a goal'}">${starred ? '★' : '☆'}</span>`;
      return `<button class="item ${st} tier-${tier.id} ${equipped ? 'equipped' : ''} ${starred ? 'starred' : ''}" data-item="${item.id}">` +
        `<span class="tier-tag tier-${tier.id}">${tier.name}</span>` + star +
        `<div class="item-preview">${window.RocketArt.render(previewRocket, { flame: false, trail: garageSlot === 'trail' })}</div>` +
        `<span class="item-name">${st !== 'owned' ? '🔒 ' : ''}${item.name}</span>${badge}</button>`;
    }).join('');
  }

  /** "Next goal" progress bar plus overall collection progress. */
  function renderGoal() {
    const d = D();
    const C = window.Catalog;
    let owned = 0, total = 0, affordable = 0;
    let goal = null;
    for (const slot of Object.keys(C.slots)) {
      for (const item of C.slots[slot]) {
        total++;
        if (d.unlocked[slot].includes(item.id)) { owned++; continue; }
        if (item.streak) continue;
        if (item.cost <= d.points) affordable++;
        else if (!goal || item.cost < goal.item.cost) goal = { slot, item };
      }
    }
    const mine = goals();
    let html = '';
    if (mine.length) {
      html += `<h4 class="goals-title">⭐ My goals <small>${mine.length}/${MAX_GOALS}</small></h4>` + mine.map(goalCard).join('');
    }
    html += `<div class="collection"><span>🏆 Collection: <b>${owned}</b> / ${total} items</span><span class="bar"><i style="width:${(owned / total) * 100}%"></i></span></div>`;
    if (affordable) html += `<p class="can-afford">🛍️ You can unlock <b>${affordable}</b> item${affordable === 1 ? '' : 's'} right now!</p>`;
    if (!mine.length) html += '<p class="goal-tip">💡 Tap the <b>☆</b> on any locked item to make it your goal!</p>';
    if (goal && !mine.length) {
      const tier = C.tierOf(goal.item);
      const r = Object.assign({}, d.rocket, { [goal.slot]: goal.item.id });
      html += `<div class="goal-card tier-${tier.id}"><div class="goal-rocket">${window.RocketArt.render(r, { flame: false, trail: goal.slot === 'trail' })}</div>` +
        `<div class="goal-info"><span class="goal-label">🎯 Next goal · <span class="tier-tag tier-${tier.id}">${tier.name}</span></span>` +
        `<b>${goal.item.name}</b><span class="bar"><i style="width:${Math.min(100, (d.points / goal.item.cost) * 100)}%"></i></span>` +
        `<small>⭐ ${d.points.toLocaleString()} / ${goal.item.cost.toLocaleString()} · ${(goal.item.cost - d.points).toLocaleString()} to go</small></div></div>`;
    } else if (!goal && !affordable) {
      html += '<p class="can-afford">🌟 WOW! You own every item you can buy!</p>';
    }
    $('garageGoal').innerHTML = html;
  }

  function garageClick(id) {
    const d = D();
    const item = window.Catalog.get(garageSlot, id);
    const st = itemStatus(garageSlot, item);
    if (st === 'owned') {
      d.rocket[garageSlot] = id;
      window.Store.save();
      window.Sound.play('click');
      renderGarage();
      const prev = $('garagePreview');
      prev.classList.remove('pop'); void prev.offsetWidth; prev.classList.add('pop');
      return;
    }
    if (st === 'streak') {
      window.App.modal({
        title: `🔥 ${item.name}`,
        html: `<p>This is a special streak reward! Reach a <b>${item.streak}-day streak</b> to unlock it.</p><p>Your longest streak so far: <b>${d.streak.longest}</b> day${d.streak.longest === 1 ? '' : 's'}.</p>`,
        buttons: [{ label: 'OK!', cls: 'btn-green' }]
      });
      return;
    }
    if (d.points < item.cost) {
      window.Sound.play('error');
      window.App.toast(`You need ${item.cost - d.points} more ⭐ points. Race to earn more!`);
      const btn = document.querySelector(`#itemGrid [data-item="${id}"]`);
      if (btn) { btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake'); }
      return;
    }
    window.App.modal({
      title: `Unlock ${item.name}?`,
      // tier shown in the body below
      html: `<div class="modal-rocket">${window.RocketArt.render(Object.assign({}, d.rocket, { [garageSlot]: id }))}</div><p><span class="tier-tag tier-${window.Catalog.tierOf(item).id}">${window.Catalog.tierOf(item).name}</span></p><p>This costs <b>⭐ ${item.cost}</b>. You have <b>⭐ ${d.points}</b>.</p>`,
      buttons: [
        { label: 'Not now', cls: 'btn-grey' },
        { label: `Unlock for ⭐ ${item.cost}`, cls: 'btn-green', action: () => {
          d.points -= item.cost;
          d.unlocked[garageSlot].push(id);
          d.wishlist = (d.wishlist || []).filter((w) => w !== `${garageSlot}:${id}`);
          d.rocket[garageSlot] = id;
          window.Store.save();
          window.Sound.play('unlock');
          const tierId = window.Catalog.tierOf(item).id;
          window.App.confetti(tierId === 'legendary' ? 200 : tierId === 'epic' ? 110 : 60);
          window.App.toast(tierId === 'legendary' ? `🌟 LEGENDARY! You unlocked ${item.name}! 🌟` :
            tierId === 'epic' ? `💜 EPIC! You unlocked ${item.name}!` : `🎉 Unlocked ${item.name}!`);
          renderGarage();
          renderMenu();
        } }
      ]
    });
  }

  // ---------------- STREAK ----------------
  let calOffset = 0;

  function renderStreak() {
    const d = D();
    const s = d.streak;
    $('streakNumber').textContent = s.current;
    $('streakLongest').textContent = s.longest;
    $('streakFlame').classList.toggle('lit', s.current > 0);
    let msg;
    if (window.Store.playedToday()) msg = '✔ You\'ve raced today — streak safe! Come back tomorrow to keep it growing.';
    else if (s.current > 0) msg = '⏰ Finish a race today to keep your streak going!';
    else msg = '🚀 Finish a race today to start a new streak!';
    $('streakMsg').textContent = msg;

    $('milestones').innerHTML = window.Catalog.milestones.map((m) => {
      const done = s.longest >= m.days;
      const prog = Math.min(1, s.current / m.days);
      const rewards = m.rewards.map(([slot, id]) => {
        const item = window.Catalog.get(slot, id);
        const icon = item.emoji || item.icon || '🎨';
        return `<span class="reward-pill">${slot === 'colour' ? '🎨' : icon} ${item.name}</span>`;
      }).join('');
      return `<div class="milestone ${done ? 'done' : ''}">` +
        `<div class="ms-badge">${done ? '🏆' : '🔒'}<b>${m.days}</b><small>days</small></div>` +
        `<div class="ms-body"><div class="ms-title">${m.title} ${done ? '— unlocked!' : ''}</div>` +
        `<div class="ms-rewards">${rewards}<span class="reward-pill">⭐ +${m.bonus}</span></div>` +
        `<div class="bar"><i style="width:${(done ? 1 : prog) * 100}%"></i></div></div></div>`;
    }).join('');

    renderCalendar();
  }

  function renderCalendar() {
    const d = D();
    const now = new Date();
    const view = new Date(now.getFullYear(), now.getMonth() + calOffset, 1);
    const year = view.getFullYear(), month = view.getMonth();
    $('calTitle').textContent = view.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    const played = new Set(d.streak.days);
    const today = window.Store.todayStr();
    const firstDow = (view.getDay() + 6) % 7; // Monday first
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    let html = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((x) => `<div class="cal-dow">${x}</div>`).join('');
    for (let i = 0; i < firstDow; i++) html += '<div class="cal-day empty"></div>';
    for (let day = 1; day <= daysInMonth; day++) {
      const ds = window.Store.todayStr(new Date(year, month, day));
      const cls = (played.has(ds) ? ' played' : '') + (ds === today ? ' today' : '');
      html += `<div class="cal-day${cls}"><span>${day}</span>${played.has(ds) ? '<i>🔥</i>' : ''}</div>`;
    }
    $('calendar').innerHTML = html;
    document.querySelector('[data-action="cal-next"]').disabled = calOffset >= 0;
  }

  function moveCalendar(delta) {
    calOffset = Math.min(0, calOffset + delta);
    renderCalendar();
  }

  // ---------------- STATS ----------------
  function lineChart(values, opts) {
    if (values.length < 2) return '<p class="empty-chart">Play a few more races to see your progress line! 📈</p>';
    const W = 320, H = 150, P = 28;
    const max = opts.max != null ? opts.max : Math.max(...values) * 1.15;
    const min = opts.min != null ? opts.min : 0;
    const x = (i) => P + (i / (values.length - 1)) * (W - P - 10);
    const y = (v) => H - P + 6 - ((v - min) / (max - min || 1)) * (H - P - 14);
    const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    const area = `${x(0)},${H - P + 6} ${pts} ${x(values.length - 1)},${H - P + 6}`;
    const gridVals = [min, (min + max) / 2, max];
    const grid = gridVals.map((v) => `<line x1="${P}" x2="${W - 10}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${P - 4}" y="${y(v) + 4}" class="axis" text-anchor="end">${opts.fmt(v)}</text>`).join('');
    const dots = values.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="${opts.colour}"><title>${opts.fmt(v)}</title></circle>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" class="line-chart">${grid}<polygon points="${area}" fill="${opts.colour}" opacity=".18"/>` +
      `<polyline points="${pts}" fill="none" stroke="${opts.colour}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${dots}` +
      `<text x="${P}" y="${H - 4}" class="axis">older</text><text x="${W - 10}" y="${H - 4}" class="axis" text-anchor="end">latest</text></svg>`;
  }

  function trendNote(values, higherIsBetter, unit) {
    if (values.length < 4) return '';
    const half = Math.floor(values.length / 2);
    const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
    const early = avg(values.slice(0, half)), late = avg(values.slice(half));
    const better = higherIsBetter ? late > early * 1.02 : late < early * 0.98;
    if (better) return `<p class="trend good">📈 You're improving! ${unit}</p>`;
    return '<p class="trend">Keep going — practice makes progress! 💪</p>';
  }

  function renderStats() {
    const d = D();
    const t = d.totals;
    const acc = t.questions ? t.correct / t.questions : 0;
    const avg = t.questions ? t.time / t.questions : 0;
    const tiles = [
      ['🏁', 'Races completed', t.races],
      ['🏆', 'Wins', t.wins],
      ['✅', 'Correct answers', t.correct],
      ['📝', 'Questions answered', t.questions],
      ['🎯', 'Overall accuracy', t.questions ? pct(acc) : '–'],
      ['⚡', 'Average answer', t.questions ? secs(avg) : '–'],
      ['🥇', 'Best finish', t.bestPosition ? window.Race.ordinal(t.bestPosition) : '–'],
      ['🔥', 'Current streak', d.streak.current + (d.streak.current === 1 ? ' day' : ' days')],
      ['🌟', 'Longest streak', d.streak.longest + (d.streak.longest === 1 ? ' day' : ' days')],
      ['⭐', 'Points earned', d.pointsEarned]
    ];
    $('statTiles').innerHTML = tiles.map((x) => `<div class="stat-tile"><span class="st-icon">${x[0]}</span><span class="st-val">${x[2]}</span><span class="st-label">${x[1]}</span></div>`).join('');

    $('statsEncourage').textContent = t.races + t.practice === 0
      ? '👋 Play your first race to start filling up your stats!'
      : '🚀 Try to beat your own records — you vs. you is the best race of all!';

    const hist = d.history.filter((h) => h.attempted > 0).slice(-15);
    const accVals = hist.map((h) => h.acc * 100);
    const spdVals = hist.map((h) => h.avgTime / 1000);
    $('chartAccuracy').innerHTML = lineChart(accVals, { min: 0, max: 100, colour: '#51cf66', fmt: (v) => Math.round(v) + '%' }) +
      trendNote(accVals, true, 'Your accuracy is going up.');
    $('chartSpeed').innerHTML = lineChart(spdVals, { min: 0, colour: '#ffd43b', fmt: (v) => v.toFixed(1) + 's' }) +
      trendNote(spdVals, false, 'You\'re answering faster.');

    // Most practised skills
    const cats = Object.entries(d.catStats).sort((a, b) => b[1].attempted - a[1].attempted).slice(0, 8);
    if (!cats.length) {
      $('chartCats').innerHTML = '<p class="empty-chart">No skills practised yet.</p>';
    } else {
      const max = cats[0][1].attempted;
      $('chartCats').innerHTML = cats.map(([id, c]) => {
        const info = window.Questions.SUB_INDEX[id] || { name: id, group: 'mixed' };
        const g = window.Questions.GROUPS.find((x) => x.id === info.group);
        return `<div class="hbar"><span class="hbar-label">${g ? g.icon : ''} ${info.name}</span>` +
          `<span class="hbar-track"><i style="width:${(c.attempted / max) * 100}%;background:${g ? g.colour : '#ccc'}"></i></span>` +
          `<span class="hbar-val">${c.attempted}<small> · ${pct(c.correct / Math.max(1, c.attempted))}</small></span></div>`;
      }).join('');
    }

    // Skill levels (AUTO)
    const concrete = window.Questions.CONCRETE.filter((k) => !window.Questions.SUB_INDEX[k].hidden);
    $('skillLevels').innerHTML = concrete.map((k) => {
      const info = window.Questions.SUB_INDEX[k];
      const g = window.Questions.GROUPS.find((x) => x.id === info.group);
      if (!window.Adaptive.tried(k)) {
        return `<div class="skill"><span class="skill-name">${g.icon} ${info.name}</span><span class="skill-label muted">Not tried yet</span><span class="bar"><i style="width:0"></i></span></div>`;
      }
      const L = window.Adaptive.level(k);
      const lab = window.Adaptive.label(L);
      return `<div class="skill"><span class="skill-name">${g.icon} ${info.name}</span>` +
        `<span class="skill-label" style="color:${lab.colour}">${lab.icon} ${lab.name}</span>` +
        `<span class="bar"><i style="width:${Math.max(6, window.Adaptive.progress(L) * 100)}%;background:${lab.colour}"></i></span></div>`;
    }).join('');

    // Personal bests table
    const bests = Object.entries(d.bests);
    if (!bests.length) {
      $('pbTable').innerHTML = '<p class="empty-chart">Finish a race to set your first personal best! 🏅</p>';
    } else {
      const rows = bests.sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, 12).map(([key, b]) => {
        const [mode, setting, sub, diff] = key.split('|');
        const info = window.Questions.SUB_INDEX[sub] || { name: sub };
        const race = mode === 'timed' ? `⏱️ ${setting >= 60 ? setting / 60 + ' min' : setting + ' sec'}` : `🎯 ${setting} questions`;
        const main = mode === 'timed' ? `${b.correct} correct` : (b.time ? fmtDuration(b.time) : '–');
        return `<tr><td>${info.name}</td><td>${race}</td><td class="cap">${diff}</td><td><b>${main}</b></td><td>${pct(b.accuracy || 0)}</td><td>${b.position ? window.Race.ordinal(b.position) : '–'}</td></tr>`;
      }).join('');
      $('pbTable').innerHTML = `<div class="table-wrap"><table class="pb-table"><thead><tr><th>Skill</th><th>Race</th><th>Level</th><th>Best score</th><th>Best accuracy</th><th>Best place</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    }
  }

  // ---------------- SETTINGS ----------------
  function renderSettings() {
    const d = D();
    const st = d.settings;
    $('sfxOn').checked = st.sfxOn;
    $('musicOn').checked = st.musicOn;
    $('sfxVol').value = Math.round(st.sfxVol * 100);
    $('musicVol').value = Math.round(st.musicVol * 100);
    $('animOn').checked = st.animations;
    $('nameInput').value = d.name;
    const acc = window.Accounts.get(window.Store.account());
    $('accountName').textContent = acc ? acc.username : '—';
    const t = d.totals;
    const owned = Object.values(d.unlocked).reduce((s, a) => s + a.length, 0);
    const total = Object.values(window.Catalog.slots).reduce((s, a) => s + a.length, 0);
    $('savedSummary').innerHTML = `<ul>
      <li><span>Player</span><b>${esc(d.name || '—')}</b></li>
      <li><span>Points</span><b>⭐ ${d.points} (earned ${d.pointsEarned})</b></li>
      <li><span>Races / practice sessions</span><b>${t.races} / ${t.practice}</b></li>
      <li><span>Questions answered</span><b>${t.questions}</b></li>
      <li><span>Streak (longest)</span><b>${d.streak.current} (${d.streak.longest})</b></li>
      <li><span>Garage items unlocked</span><b>${owned} / ${total}</b></li>
      <li><span>Skills with AUTO levels</span><b>${Object.values(d.ability).filter((a) => a.n > 0).length}</b></li>
      <li><span>Save size</span><b>${window.Store.sizeKB()} KB</b></li>
    </ul>` + (window.Store.available ? '' : '<p class="warn">⚠️ This browser is blocking local storage, so progress can\'t be saved right now.</p>');
  }

  window.Screens = {
    renderMenu, renderResults, renderGarage, garageClick, toggleStar, openGoal, goals, renderStreak, moveCalendar, renderStats, renderSettings,
    fmtDuration
  };
})();
