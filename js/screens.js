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
    $('menuCrystals').textContent = `💠 ${d.crystals || 0}`;
    const qs = window.Quests.ensure();
    const qDone = qs.list.filter((q) => q.done).length;
    $('menuQuestBadge').textContent = qs.allDone ? '✔' : `${qDone}/3`;
    $('menuQuestBadge').classList.toggle('all-done', qs.allDone);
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
      const cosmic = !!item.crystals;
      const have = streak ? d.streak.longest : cosmic ? (d.crystals || 0) : d.points;
      const need = streak ? item.streak : cosmic ? item.crystals : item.cost;
      return { key: w, slot, item, have: Math.min(have, need), need, ready: !streak && have >= need, streak, cosmic, pct: Math.min(100, (have / need) * 100) };
    }).filter(Boolean);
  }

  function goalText(g) {
    if (g.ready) return '🎉 Ready to unlock!';
    if (g.streak) return `🔥 ${g.have} / ${g.need}-day streak`;
    if (g.cosmic) return `💠 ${g.have} / ${g.need} crystals · ${g.need - g.have} to go`;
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
    const r = withItem(d.rocket, g.slot, g.item.id);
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
    const rows = reward.breakdown.map((b) => `<li class="${b[1] < 0 ? 'minus' : ''}"><span>${b[0]}</span><b>${b[1] < 0 ? '−' + Math.abs(b[1]) : b[1] === 0 ? '✔' : '+' + b[1]}</b></li>`).join('');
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
  /**
   * The rocket shown in the garage. It can include items being tried on (not owned yet).
   * The saved rocket (data.rocket) only ever holds owned items, so progress is always safe.
   */
  let draft = null;

  const clone = (r) => Object.assign({}, r, { decoration: window.Catalog.decoList(r.decoration) });
  const owns = (slot, id) => D().unlocked[slot].includes(id);

  /** A copy of a rocket wearing one more item (decorations stack, others swap). */
  function withItem(rocket, slot, id) {
    const r = clone(rocket);
    if (slot === 'decoration') r.decoration = window.Catalog.addDeco(r.decoration, id);
    else r[slot] = id;
    return r;
  }
  function isOn(rocket, slot, id) {
    if (slot === 'decoration') {
      const list = window.Catalog.decoList(rocket.decoration);
      return id === 'none' ? list.length === 0 : list.includes(id);
    }
    return rocket[slot] === id;
  }

  function ensureDraft() { if (!draft) draft = clone(D().rocket); return draft; }

  /** Items in the garage rocket the player doesn't own yet. */
  function triedItems() {
    if (!draft) return [];
    const C = window.Catalog;
    const out = [];
    for (const slot of ['colour', 'driver', 'trail']) if (!owns(slot, draft[slot])) out.push({ slot, item: C.get(slot, draft[slot]) });
    C.decoList(draft.decoration).forEach((id) => { if (!owns('decoration', id)) out.push({ slot: 'decoration', item: C.get('decoration', id) }); });
    return out;
  }
  const buyable = (list) => list.filter((t) => !t.item.streak);
  const costOf = (list) => buyable(list).reduce((n, t) => n + (t.item.crystals ? 0 : t.item.cost), 0);
  const crystalCostOf = (list) => buyable(list).reduce((n, t) => n + (t.item.crystals || 0), 0);
  /** "⭐ 1,200", "💠 5" or "⭐ 1,200 + 💠 5" */
  const priceText = (pts, cr) => [pts ? `⭐ ${pts.toLocaleString()}` : '', cr ? `💠 ${cr}` : ''].filter(Boolean).join(' + ');
  const itemPrice = (item) => (item.crystals ? `💠 ${item.crystals}` : `⭐ ${item.cost.toLocaleString()}`);
  const canAfford = (item) => (item.crystals ? (D().crystals || 0) >= item.crystals : D().points >= item.cost);
  const spend = (item) => { const d = D(); if (item.crystals) d.crystals -= item.crystals; else d.points -= item.cost; };

  /** Save the owned part of the garage rocket. Owned decorations covered only by a tried-on item stay saved. */
  function commit() {
    const d = D();
    const C = window.Catalog;
    const r = d.rocket;
    for (const slot of ['colour', 'driver', 'trail']) if (owns(slot, draft[slot])) r[slot] = draft[slot];
    const mine = C.decoList(draft.decoration).filter((id) => owns('decoration', id));
    const tried = C.decoList(draft.decoration).filter((id) => !owns('decoration', id));
    let keep = mine.slice();
    C.decoList(r.decoration).forEach((id) => {
      if (!keep.includes(id) && tried.some((t) => C.decoClash(t, id)) && !keep.some((k) => C.decoClash(k, id))) keep.push(id);
    });
    r.decoration = keep;
    window.Store.save();
  }

  function popPreview() {
    const prev = $('garagePreview');
    prev.classList.remove('pop'); void prev.offsetWidth; prev.classList.add('pop');
  }

  function itemStatus(slot, item) {
    if (owns(slot, item.id)) return 'owned';
    if (item.streak) return 'streak';
    return 'locked';
  }

  function unlockFx(item) {
    window.Sound.play('unlock');
    const tierId = window.Catalog.tierOf(item).id;
    window.App.confetti(tierId === 'legendary' ? 200 : tierId === 'epic' ? 110 : 60);
  }

  /** Spend points on one item and wear it. Returns false if it can't be bought. */
  function buy(slot, id, quiet) {
    const d = D();
    const item = window.Catalog.get(slot, id);
    if (owns(slot, id) || item.streak || !canAfford(item)) return false;
    spend(item);
    d.unlocked[slot].push(id);
    d.wishlist = (d.wishlist || []).filter((w) => w !== `${slot}:${id}`);
    ensureDraft();
    if (!isOn(draft, slot, id)) draft = withItem(draft, slot, id);
    commit();
    if (!quiet) {
      unlockFx(item);
      const tierId = window.Catalog.tierOf(item).id;
      window.App.toast(tierId === 'legendary' ? `🌟 LEGENDARY! You unlocked ${item.name}! 🌟` :
        tierId === 'epic' ? `💜 EPIC! You unlocked ${item.name}!` : `🎉 Unlocked ${item.name}!`);
    }
    return true;
  }

  function renderGarage(slot) {
    if (slot) garageSlot = slot;
    const d = D();
    ensureDraft();
    const C = window.Catalog;
    $('garagePoints').textContent = `⭐ ${d.points.toLocaleString()} · 💠 ${d.crystals || 0}`;
    $('garagePreview').innerHTML = window.RocketArt.render(draft);
    const decos = C.decoList(draft.decoration).map((id) => C.get('decoration', id).name);
    const tried = triedItems();
    $('garageCaption').innerHTML = `<b>${C.get('colour', draft.colour).name}</b> rocket · ` +
      `${decos.length ? decos.join(' + ') : 'Plain'} · driven by <b>${C.get('driver', draft.driver).name}</b> · ${C.get('trail', draft.trail).name}` +
      (tried.length ? `<span class="trying-note">👀 Trying on ${tried.length} item${tried.length === 1 ? '' : 's'}` +
        (priceText(costOf(tried), crystalCostOf(tried)) ? ` · ${priceText(costOf(tried), crystalCostOf(tried))} to buy` : '') +
        ` <button class="btn-small btn-green" data-action="tryon-buy">Buy</button> <button class="btn-small btn-red" data-action="tryon-discard">Discard</button></span>` : '');
    document.querySelectorAll('#garageTabs button').forEach((b) => b.classList.toggle('active', b.dataset.slot === garageSlot));

    // Tab labels with how many you own
    const tabIcons = { bundle: '🎁 Bundles', colour: '🎨 Colours', decoration: '✨ Decorations', driver: '👩‍🚀 Drivers', trail: '🌈 Trails' };
    document.querySelectorAll('#garageTabs button').forEach((b) => {
      const s = b.dataset.slot;
      const n = s === 'bundle' ? C.bundles.filter((bd) => bd.items.every(([sl, id]) => owns(sl, id))).length : d.unlocked[s].length;
      const all = s === 'bundle' ? C.bundles.length : C.slots[s].length;
      b.innerHTML = `${tabIcons[s]} <small>${n}/${all}</small>`;
    });

    renderGoal();

    if (garageSlot === 'bundle') { renderBundles(); return; }

    // Cheapest first, streak rewards at the end
    const sortKey = (i) => (i.streak ? 2e6 + i.streak : i.crystals ? 1e6 + i.crystals : i.cost);
    const items = C.slots[garageSlot].slice().sort((a, b) => sortKey(a) - sortKey(b));
    $('itemGrid').className = 'item-grid';
    $('itemGrid').innerHTML = (garageSlot === 'decoration' ? '<p class="grid-tip">✨ Mix and match! Wear one of each kind: a pattern, a sticker, a hat, wings and more. Tap one you\'re wearing to take it off.</p>' : '') +
      items.map((item) => {
        const st = itemStatus(garageSlot, item);
        const tier = C.tierOf(item);
        const wearing = isOn(draft, garageSlot, item.id);
        const trying = wearing && st !== 'owned';
        const previewRocket = withItem(draft, garageSlot, item.id);
        let badge;
        if (trying) badge = '<span class="badge badge-try">👀 Trying on</span>';
        else if (wearing) badge = `<span class="badge badge-on">${garageSlot === 'decoration' && item.id !== 'none' ? 'Wearing ✔' : 'Equipped'}</span>`;
        else if (st === 'owned') badge = `<span class="badge badge-own">${garageSlot === 'decoration' && item.id !== 'none' ? 'Tap to add' : 'Tap to use'}</span>`;
        else if (st === 'streak') badge = `<span class="badge badge-streak">🔥 ${item.streak}-day streak</span>`;
        else badge = `<span class="badge ${canAfford(item) ? 'badge-buy' : 'badge-lock'} ${item.crystals ? 'badge-crystal' : ''}">${itemPrice(item)}</span>`;
        const key = `${garageSlot}:${item.id}`;
        const starred = (d.wishlist || []).includes(key);
        const star = st === 'owned' ? '' :
          `<span class="star-btn ${starred ? 'on' : ''}" data-action="star" data-star="${key}" role="button" aria-label="${starred ? 'Remove from goals' : 'Make this a goal'}" title="${starred ? 'Remove from goals' : 'Make this a goal'}">${starred ? '★' : '☆'}</span>`;
        return `<button class="item ${st} tier-${tier.id} ${wearing && !trying ? 'equipped' : ''} ${trying ? 'trying' : ''} ${starred ? 'starred' : ''}" data-item="${item.id}">` +
          `<span class="tier-tag tier-${tier.id}">${tier.name}</span>` + star +
          `<div class="item-preview">${window.RocketArt.render(previewRocket, { flame: false, trail: garageSlot === 'trail' })}</div>` +
          `<span class="item-name">${st !== 'owned' ? '🔒 ' : ''}${item.name}</span>${badge}</button>`;
      }).join('');
  }

  /** Put an item on (or take a decoration off) the garage rocket. */
  function wear(slot, id) {
    ensureDraft();
    if (slot === 'decoration' && id !== 'none' && isOn(draft, slot, id)) {
      draft.decoration = draft.decoration.filter((x) => x !== id);
    } else {
      draft = withItem(draft, slot, id);
    }
    commit();
    renderGarage();
    popPreview();
  }

  function garageClick(id) {
    const d = D();
    const C = window.Catalog;
    const slot = garageSlot;
    const item = C.get(slot, id);
    const st = itemStatus(slot, item);
    ensureDraft();
    if (st === 'owned') {
      window.Sound.play('click');
      if (item.custom) { if (!isOn(draft, slot, id)) wear(slot, id); customDriverPrompt(); return; }
      wear(slot, id); return;
    }

    const trying = isOn(draft, slot, id);
    const tier = C.tierOf(item);
    const cosmic = !!item.crystals;
    const short = cosmic ? item.crystals - (d.crystals || 0) : item.cost - d.points;
    const tryBtn = trying
      ? { label: '↩️ Take off', cls: 'btn-grey', action: () => { window.Sound.play('click'); takeOff(slot, id); } }
      : { label: '👀 Try on', cls: 'btn-blue', action: () => { window.Sound.play('click'); wear(slot, id); window.App.toast(`👀 Trying on ${item.name}`); } };
    let text, buttons;
    if (st === 'streak') {
      text = `<p>This is a special streak reward! Reach a <b>${item.streak}-day streak</b> to unlock it.</p><p>Your longest streak so far: <b>${d.streak.longest}</b> day${d.streak.longest === 1 ? '' : 's'}.</p>`;
      buttons = [{ label: 'Not now', cls: 'btn-grey' }, tryBtn];
    } else if (short > 0) {
      text = cosmic
        ? `<p>This Cosmic item costs <b>💠 ${item.crystals}</b> Cosmic Crystals. You have <b>💠 ${d.crystals || 0}</b>.</p><p>Finish all 3 📋 daily quests to earn a crystal each day!</p>`
        : `<p>This costs <b>⭐ ${item.cost.toLocaleString()}</b>. You need <b>${short.toLocaleString()}</b> more points. Race to earn more!</p>`;
      buttons = [{ label: 'Not now', cls: 'btn-grey' }, tryBtn];
    } else {
      text = cosmic
        ? `<p>This Cosmic item costs <b>💠 ${item.crystals}</b>. You have <b>💠 ${d.crystals || 0}</b>.</p>`
        : `<p>This costs <b>⭐ ${item.cost.toLocaleString()}</b>. You have <b>⭐ ${d.points.toLocaleString()}</b>.</p>`;
      buttons = [{ label: 'Not now', cls: 'btn-grey' }, tryBtn,
        { label: `Unlock for ${itemPrice(item)}`, cls: 'btn-green', action: () => { buy(slot, id); renderGarage(); renderMenu(); if (item.custom) customDriverPrompt(); } }];
    }
    if (short > 0 && st !== 'streak') {
      window.Sound.play('error');
      const btn = document.querySelector(`#itemGrid [data-item="${id}"]`);
      if (btn) { btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake'); }
    }
    window.App.modal({
      title: `${trying ? '👀 ' : ''}${item.name}`,
      html: `<div class="modal-rocket">${window.RocketArt.render(withItem(draft, slot, id))}</div>` +
        `<p><span class="tier-tag tier-${tier.id}">${tier.name}</span> ${C.slotNames[slot]}</p>` + text,
      buttons
    });
  }

  function takeOff(slot, id) {
    const d = D();
    ensureDraft();
    if (slot === 'decoration') draft.decoration = draft.decoration.filter((x) => x !== id);
    else draft[slot] = d.rocket[slot]; // back to the one you own
    commit();
    renderGarage();
    popPreview();
  }

  function discardTryOn() {
    draft = clone(D().rocket);
    renderGarage();
  }

  /** Buy everything being tried on. Streak rewards can't be bought, so those come off. */
  function buyTryOn() {
    const d = D();
    const tried = triedItems();
    const cost = costOf(tried), ccost = crystalCostOf(tried);
    if (d.points < cost || (d.crystals || 0) < ccost) return false;
    buyable(tried).forEach((t) => {
      spend(t.item);
      d.unlocked[t.slot].push(t.item.id);
      d.wishlist = (d.wishlist || []).filter((w) => w !== `${t.slot}:${t.item.id}`);
    });
    draft = clone(draft);
    tried.filter((t) => t.item.streak).forEach((t) => {
      if (t.slot === 'decoration') draft.decoration = draft.decoration.filter((x) => x !== t.item.id);
      else draft[t.slot] = d.rocket[t.slot];
    });
    commit();
    const best = buyable(tried).map((t) => t.item).sort((a, b) => (b.crystals ? 1e9 : b.cost) - (a.crystals ? 1e9 : a.cost))[0];
    if (best) unlockFx(best);
    window.App.toast(`🎉 Unlocked ${buyable(tried).length} item${buyable(tried).length === 1 ? '' : 's'}!`);
    return true;
  }

  /** The try-on summary: buy everything or discard. `then` runs after either choice. */
  function tryOnPrompt(then) {
    const d = D();
    const C = window.Catalog;
    const tried = triedItems();
    if (!tried.length) return false;
    const cost = costOf(tried), ccost = crystalCostOf(tried);
    const canBuy = d.points >= cost && (d.crystals || 0) >= ccost;
    const total = priceText(cost, ccost);
    const short = priceText(Math.max(0, cost - d.points), Math.max(0, ccost - (d.crystals || 0)));
    const streakOnes = tried.filter((t) => t.item.streak);
    window.App.modal({
      title: `👀 You're trying on ${tried.length} item${tried.length === 1 ? '' : 's'}`,
      html: `<div class="modal-rocket">${window.RocketArt.render(draft)}</div>` +
        `<ul class="tryon-list">${tried.map((t) => `<li><span class="tier-tag tier-${C.tierOf(t.item).id}">${C.tierOf(t.item).name}</span> <b>${t.item.name}</b> <small>${C.slotNames[t.slot]}</small>` +
          `<span class="tryon-price">${t.item.streak ? `🔥 ${t.item.streak}-day streak` : itemPrice(t.item)}</span></li>`).join('')}</ul>` +
        (total ? `<p>Total: <b>${total}</b> · You have <b>${priceText(d.points, ccost ? (d.crystals || 0) : 0) || '⭐ 0'}</b></p>` : '') +
        (streakOnes.length ? '<p><small>🔥 Streak rewards can\'t be bought, so they will come off.</small></p>' : '') +
        (!canBuy ? `<p>You need <b>${short}</b> more to buy them all.</p>` : ''),
      buttons: [
        { label: '🗑️ Discard', cls: 'btn-red', action: () => { window.Sound.play('click'); discardTryOn(); if (then) then(); } },
        total && canBuy
          ? { label: `Buy all for ${total}`, cls: 'btn-green', action: () => { buyTryOn(); draft = null; renderMenu(); if (then) then(); else renderGarage(); } }
          : total ? { label: `Need ${short} more`, cls: 'btn-grey', disabled: true }
          : { label: 'Keep looking', cls: 'btn-grey' }
      ]
    });
    return true;
  }

  /** Called when leaving the garage. Returns true if the player has to choose first. */
  function leaveGarage(then) {
    if (tryOnPrompt(() => { draft = null; then(); })) return true;
    draft = null;
    return false;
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
        if (item.streak || item.crystals) continue;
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
      const r = withItem(d.rocket, goal.slot, goal.item.id);
      html += `<div class="goal-card tier-${tier.id}"><div class="goal-rocket">${window.RocketArt.render(r, { flame: false, trail: goal.slot === 'trail' })}</div>` +
        `<div class="goal-info"><span class="goal-label">🎯 Next goal · <span class="tier-tag tier-${tier.id}">${tier.name}</span></span>` +
        `<b>${goal.item.name}</b><span class="bar"><i style="width:${Math.min(100, (d.points / goal.item.cost) * 100)}%"></i></span>` +
        `<small>⭐ ${d.points.toLocaleString()} / ${goal.item.cost.toLocaleString()} · ${(goal.item.cost - d.points).toLocaleString()} to go</small></div></div>`;
    } else if (!goal && !affordable) {
      html += '<p class="can-afford">🌟 WOW! You own every item you can buy!</p>';
    }
    $('garageGoal').innerHTML = html;
  }

  // ---------------- MY OWN DRIVER ----------------
  const DRIVER_SLOT_COST = 4;  // 💠 for each extra driver slot
  const MAX_DRIVERS = 8;
  let makingDriver = false;    // true while the "make a new driver" screen is open

  const sameDriver = (a, b) => !!a && !!b && JSON.stringify(a) === JSON.stringify(b);

  /** A small round face for a saved driver. */
  function driverFace(c) {
    if (c.img && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(c.img)) return `<img src="${c.img}" alt="">`;
    return `<span>${String(c.emoji || '📸').replace(/[<>&"']/g, '')}</span>`;
  }

  /** The collection of drivers the player has made: tap one to use it, or make a new one. */
  function customDriverPrompt() {
    const d = D();
    const list = d.customDrivers || [];
    if (!list.length) { customDriverCreate(); return; }
    makingDriver = false;
    const r = Object.assign(clone(draft || d.rocket), { driver: 'custom' });
    const free = list.length < d.customSlots;
    const full = list.length >= MAX_DRIVERS;
    const tiles = list.map((c, i) => `<div class="cd-tile ${sameDriver(c, d.customDriver) ? 'on' : ''}">` +
        `<button class="cd-face" data-action="custom-use" data-idx="${i}" aria-label="Use driver ${i + 1}">${driverFace(c)}</button>` +
        (list.length > 1 ? `<button class="cd-del" data-action="custom-del" data-idx="${i}" aria-label="Remove driver ${i + 1}">✕</button>` : '') +
        `</div>`).join('') +
      (full ? '' : `<div class="cd-tile"><button class="cd-face cd-new" data-action="custom-new"><span>➕</span><small>${free ? 'Free' : `💠 ${DRIVER_SLOT_COST}`}</small></button></div>`);
    window.App.modal({
      title: '📸 My Own Drivers',
      html: `<div class="modal-rocket">${window.RocketArt.render(r)}</div>` +
        '<p>Tap a driver to use it, or make a new one!</p>' +
        `<div class="cd-grid">${tiles}</div>` +
        `<p class="small-note">${list.length} / ${d.customSlots} driver slot${d.customSlots === 1 ? '' : 's'} used` +
        (full ? '' : ` · extra slots cost 💠 ${DRIVER_SLOT_COST}`) + '. Pictures only stay on this device.</p>',
      buttons: [{ label: 'Done ✔', cls: 'btn-green' }]
    });
  }

  /** Make a new driver from a picture or an emoji. */
  function customDriverCreate() {
    const d = D();
    makingDriver = true;
    const r = Object.assign(clone(draft || d.rocket), { driver: 'custom' });
    window.App.modal({
      title: '📸 Make a new driver',
      html: `<div class="modal-rocket">${window.RocketArt.render(r)}</div>` +
        '<p>Pick a picture for your pilot, or type any emoji!</p>' +
        '<p><button class="btn-small btn-blue" data-action="custom-pic">🖼️ Choose a picture</button></p>' +
        '<div class="emoji-row"><input type="text" id="customEmoji" maxlength="12" placeholder="🦖" aria-label="Emoji for your driver">' +
        '<button class="btn-small btn-green" data-action="custom-emoji">Use emoji</button></div>' +
        '<p class="small-note">Your picture only stays on this device.</p>',
      buttons: (d.customDrivers || []).length
        ? [{ label: '← Back', cls: 'btn-grey', action: () => customDriverPrompt() }]
        : [{ label: 'Later', cls: 'btn-grey', action: () => { makingDriver = false; } }]
    });
  }

  /** Tapped "➕": use a free slot, or buy one with crystals. */
  function newCustomDriver() {
    const d = D();
    const list = d.customDrivers || [];
    if (list.length >= MAX_DRIVERS) return;
    if (list.length < d.customSlots) { customDriverCreate(); return; }
    const can = (d.crystals || 0) >= DRIVER_SLOT_COST;
    window.App.modal({
      title: '➕ Another driver slot',
      html: `<p>Keep one more of your own drivers for <b>💠 ${DRIVER_SLOT_COST}</b>. You have <b>💠 ${d.crystals || 0}</b>.</p>` +
        (can ? '' : '<p>Finish all 3 📋 daily quests to earn a crystal each day!</p>'),
      buttons: [
        { label: '← Back', cls: 'btn-grey', action: () => customDriverPrompt() },
        can ? { label: `Buy for 💠 ${DRIVER_SLOT_COST}`, cls: 'btn-green', action: () => {
          d.crystals -= DRIVER_SLOT_COST;
          d.customSlots += 1;
          window.Store.save();
          window.Sound.play('unlock');
          window.App.toast('➕ New driver slot unlocked!');
          customDriverCreate();
        } } : { label: `Need 💠 ${DRIVER_SLOT_COST - (d.crystals || 0)} more`, cls: 'btn-grey', disabled: true }
      ]
    });
  }

  /** Wear "My Own Driver" with this face. */
  function useCustomDriver(i) {
    const d = D();
    const c = (d.customDrivers || [])[i];
    if (!c) return;
    d.customDriver = c;
    window.Store.save();
    window.Sound.play('click');
    ensureDraft();
    if (draft.driver !== 'custom') wear('driver', 'custom');
    else { renderGarage(); popPreview(); }
    customDriverPrompt();
  }

  function deleteCustomDriver(i) {
    const d = D();
    const c = (d.customDrivers || [])[i];
    if (!c || d.customDrivers.length < 2) return;
    window.App.modal({
      title: 'Remove this driver?',
      html: `<div class="cd-grid"><div class="cd-tile"><span class="cd-face">${driverFace(c)}</span></div></div><p>The slot stays yours, so you can make a new driver in it for free.</p>`,
      buttons: [
        { label: '← Keep it', cls: 'btn-grey', action: () => customDriverPrompt() },
        { label: '🗑️ Remove', cls: 'btn-red', action: () => {
          d.customDrivers.splice(i, 1);
          if (sameDriver(c, d.customDriver)) d.customDriver = d.customDrivers[0];
          window.Store.save();
          renderGarage();
          customDriverPrompt();
        } }
      ]
    });
  }

  /** A new picture or emoji was chosen on the "make a new driver" screen. */
  function setCustomDriver(value) {
    const d = D();
    if (!Array.isArray(d.customDrivers)) d.customDrivers = [];
    if (!makingDriver || d.customDrivers.length >= d.customSlots) { customDriverPrompt(); return; }
    makingDriver = false;
    d.customDrivers.push(value);
    d.customDriver = value;
    window.Store.save();
    window.Sound.play('unlock');
    ensureDraft();
    if (owns('driver', 'custom') && draft.driver !== 'custom') wear('driver', 'custom');
    else { renderGarage(); popPreview(); }
    customDriverPrompt();
  }

  // ---------------- DAILY QUESTS ----------------
  function questCard(q, i) {
    const pct = Math.min(100, (q.progress / q.target) * 100);
    const count = q.target > 1 ? `${Math.min(q.progress, q.target).toLocaleString()} / ${q.target.toLocaleString()}` : (q.done ? 'Done!' : 'Not yet');
    return `<div class="quest ${q.done ? 'done' : ''}"><span class="quest-icon">${q.done ? '✅' : window.Quests.icon(q)}</span>` +
      `<div class="quest-body"><b>${window.Quests.text(q)}` +
      (window.Quests.help(q).length ? ` <button class="quest-help" data-action="quest-help" data-idx="${i}" aria-label="What does this quest mean?">?</button>` : '') +
      `</b><span class="bar"><i style="width:${pct}%"></i></span><small>${count}</small></div>` +
      `<span class="quest-reward">${q.done ? '✔' : '+' + window.Quests.QUEST_POINTS + ' ⭐'}</span></div>`;
  }

  /** The ❓ button on a quest: explains it in simple words. */
  function questHelp(i) {
    const q = window.Quests.ensure().list[i];
    if (!q) return;
    window.App.modal({
      title: `${window.Quests.icon(q)} ${window.Quests.text(q)}`,
      html: `<div class="quest-help-text">${window.Quests.help(q).map((line) => `<p>${line}</p>`).join('')}</div>`,
      buttons: [{ label: 'Got it! 👍', cls: 'btn-green' }]
    });
  }

  function renderQuests() {
    const d = D();
    const Q = window.Quests;
    const qs = Q.ensure();
    const done = qs.list.filter((q) => q.done).length;
    $('questsTimer').textContent = `New quests in ${Q.timeLeft()}`;
    $('questsCrystals').textContent = `💠 ${d.crystals || 0}`;
    $('questList').innerHTML = qs.list.map((q, i) => questCard(q, i)).join('') +
      `<div class="quest quest-bonus ${qs.allDone ? 'done' : ''}"><span class="quest-icon">${qs.allDone ? '🎉' : '🎁'}</span>` +
      `<div class="quest-body"><b>${qs.allDone ? 'All quests done! See you tomorrow!' : 'Finish all 3 quests'}</b>` +
      `<span class="bar"><i style="width:${(done / 3) * 100}%"></i></span><small>${done} / 3 quests</small></div>` +
      `<span class="quest-reward">${qs.allDone ? '✔' : `+${Q.ALL_DONE_POINTS} ⭐<br>+${Q.ALL_DONE_CRYSTALS} 💠`}</span></div>`;

    // Crystal shop: perks, then Cosmic cosmetics (bought in the garage so they can be tried on)
    const C = window.Catalog;
    const perks = C.perks.map((p) => {
      const have = d.shields || 0;
      const full = have >= p.max;
      const can = !full && (d.crystals || 0) >= p.crystals;
      return `<div class="perk"><span class="perk-icon">${p.icon}</span><div class="quest-body"><b>${p.name}</b><small>${p.desc}</small><small>You have <b>${have}</b> / ${p.max}${have > p.max ? ' — bonus shields from your streak!' : ''}</small>${full ? '<small>The shop sells up to ' + p.max + ', but streak rewards can give you extra.</small>' : ''}</div>` +
        `<button class="btn-small ${can ? 'btn-green' : 'btn-grey'}" data-action="buy-perk" data-perk="${p.id}" ${can ? '' : 'disabled'}>${full ? 'Full' : '💠 ' + p.crystals}</button></div>`;
    }).join('');
    const cosmic = [];
    for (const slot of Object.keys(C.slots)) C.slots[slot].filter((i) => i.crystals).forEach((item) => cosmic.push({ slot, item }));
    cosmic.sort((a, b) => a.item.crystals - b.item.crystals);
    const base = clone(d.rocket);
    $('crystalShop').innerHTML = perks + '<h4 class="goals-title">🌌 Cosmic items</h4><div class="item-grid cosmic-grid">' +
      cosmic.map(({ slot, item }) => {
        const own = owns(slot, item.id);
        return `<button class="item tier-cosmic ${own ? 'owned' : 'locked'}" data-action="cosmic-item" data-cslot="${slot}" data-cid="${item.id}">` +
          `<span class="tier-tag tier-cosmic">Cosmic</span>` +
          `<div class="item-preview">${window.RocketArt.render(withItem(base, slot, item.id), { flame: false, trail: slot === 'trail' })}</div>` +
          `<span class="item-name">${own ? '' : '🔒 '}${item.name}</span>` +
          (own ? '<span class="badge badge-own">✔ Owned</span>' : `<span class="badge badge-crystal ${(d.crystals || 0) >= item.crystals ? 'badge-buy' : 'badge-lock'}">💠 ${item.crystals}</span>`) +
          `</button>`;
      }).join('') + '</div>';
  }

  function buyPerk(id) {
    const d = D();
    const p = window.Catalog.perks.find((x) => x.id === id);
    if (!p || (d.shields || 0) >= p.max || (d.crystals || 0) < p.crystals) return;
    window.App.modal({
      title: `${p.icon} ${p.name}`,
      html: `<p>${p.desc}</p><p>This costs <b>💠 ${p.crystals}</b>. You have <b>💠 ${d.crystals}</b>.</p>`,
      buttons: [{ label: 'Not now', cls: 'btn-grey' }, { label: `Buy for 💠 ${p.crystals}`, cls: 'btn-green', action: () => {
        d.crystals -= p.crystals;
        d.shields = (d.shields || 0) + 1;
        window.Store.save();
        window.Sound.play('unlock');
        window.App.confetti(60);
        window.App.toast('🛡️ Streak Shield ready! Your streak is protected.');
        renderQuests();
      } }]
    });
  }

  /** Open a Cosmic item in the garage, where it can be tried on or bought. */
  function openCosmic(slot, id) {
    window.App.show('garage');
    renderGarage(slot);
    const el = document.querySelector(`#itemGrid [data-item="${id}"]`);
    if (el) el.scrollIntoView({ block: 'center' });
    if (!owns(slot, id)) garageClick(id);
  }

  // ---------------- BUNDLES ----------------
  /** What's left to buy in a bundle. Cosmic bundles cost ⭐ points and 💠 crystals. */
  function bundleInfo(b) {
    const C = window.Catalog;
    const d = D();
    const items = b.items.map(([slot, id]) => ({ slot, item: C.get(slot, id), owned: owns(slot, id) }));
    const left = items.filter((i) => !i.owned);
    const pts = (list) => list.reduce((n, i) => n + (i.item.crystals ? 0 : i.item.cost), 0);
    const crs = (list) => list.reduce((n, i) => n + (i.item.crystals || 0), 0);
    const cost = pts(left), crystals = crs(left);
    return {
      items, left, cost, crystals, done: left.length === 0,
      fullCost: pts(items), fullCrystals: crs(items),
      cosmic: items.some((i) => i.item.crystals),
      canAfford: d.points >= cost && (d.crystals || 0) >= crystals,
      short: priceText(Math.max(0, cost - d.points), Math.max(0, crystals - (d.crystals || 0))),
      price: priceText(cost, crystals),
      // for sorting: a crystal counts like 1,500 points
      weight: cost + crystals * 1500
    };
  }

  /** A rocket wearing the whole bundle (its decorations replace the current ones). */
  function bundleRocket(b, base) {
    const r = clone(base || ensureDraft());
    r.decoration = [];
    b.items.forEach(([slot, id]) => { Object.assign(r, withItem(r, slot, id)); });
    return r;
  }

  function renderBundles() {
    const C = window.Catalog;
    const list = C.bundles.slice().sort((a, b) => {
      const A = bundleInfo(a), B = bundleInfo(b);
      return (A.cosmic - B.cosmic) || (A.weight - B.weight);
    });
    $('itemGrid').className = 'item-grid bundle-grid';
    $('itemGrid').innerHTML = '<p class="grid-tip">🎁 Bundles are themed sets that look amazing together. Buy one piece at a time, or the whole set! 🌌 Cosmic bundles use ⭐ points and 💠 crystals.</p>' +
      list.map((b) => {
        const info = bundleInfo(b);
        const tier = info.cosmic ? { id: 'cosmic', name: 'Cosmic' } : C.tierOf({ cost: info.fullCost });
        const price = info.done ? '<span class="badge badge-on">✔ Complete!</span>'
          : `<span class="badge ${info.canAfford ? 'badge-buy' : 'badge-lock'} ${info.cosmic ? 'badge-crystal' : ''}">${info.price}${info.left.length < info.items.length ? ' left' : ''}</span>`;
        return `<button class="item bundle tier-${tier.id} ${info.done ? 'equipped' : ''}" data-bundle="${b.id}">` +
          `<span class="tier-tag tier-${tier.id}">${tier.name}</span>` +
          `<div class="item-preview">${window.RocketArt.render(bundleRocket(b), { flame: false })}</div>` +
          `<span class="item-name">${b.icon} ${b.name}</span>` +
          `<small class="bundle-count">${info.items.length - info.left.length}/${info.items.length} owned</small>${price}</button>`;
      }).join('');
  }

  function openBundle(bid) {
    const d = D();
    const C = window.Catalog;
    const b = C.bundles.find((x) => x.id === bid);
    if (!b) return;
    ensureDraft();
    const info = bundleInfo(b);
    const rows = info.items.map(({ slot, item, owned }) => {
      const tier = C.tierOf(item);
      const r = withItem(Object.assign(clone(draft), { decoration: [] }), slot, item.id);
      const action = owned ? '<span class="badge badge-own">✔ Owned</span>'
        : canAfford(item)
          ? `<button class="btn-small btn-green" data-action="bundle-buy" data-bundle-id="${b.id}" data-bslot="${slot}" data-bid="${item.id}">${itemPrice(item)}</button>`
          : `<span class="badge badge-lock ${item.crystals ? 'badge-crystal' : ''}">${itemPrice(item)}</span>`;
      return `<li class="bundle-row ${owned ? 'owned' : ''}"><div class="bundle-mini">${window.RocketArt.render(r, { flame: false, trail: slot === 'trail' })}</div>` +
        `<div class="bundle-row-info"><b>${item.name}</b><small><span class="tier-tag tier-${tier.id}">${tier.name}</span> ${C.slotNames[slot]}</small></div>${action}</li>`;
    }).join('');
    const canAll = !info.done && info.canAfford;
    const wallet = priceText(d.points, info.crystals ? (d.crystals || 0) || 0 : 0) || '⭐ 0';
    window.App.modal({
      title: `${b.icon} ${b.name}`,
      html: `<div class="modal-rocket">${window.RocketArt.render(bundleRocket(b))}</div>` +
        `<ul class="bundle-list">${rows}</ul>` +
        (info.done ? '<p>🎉 You own the whole bundle!</p>'
          : `<p>Whole bundle: <b>${info.price}</b>${info.left.length < info.items.length ? ` for the ${info.left.length} item${info.left.length === 1 ? '' : 's'} you don't have` : ''} · You have <b>${info.crystals ? `⭐ ${d.points.toLocaleString()} + 💠 ${d.crystals || 0}` : wallet}</b></p>` +
            (canAll ? '' : `<p>You need <b>${info.short}</b> more for the whole bundle.</p>`) +
            (info.crystals ? '<p class="small-note">💠 Earn a Cosmic Crystal every day you finish all 3 daily quests.</p>' : '')),
      buttons: [
        { label: 'Not now', cls: 'btn-grey' },
        { label: info.done ? '🚀 Wear it' : '👀 Try on', cls: 'btn-blue', action: () => {
          window.Sound.play('click');
          draft = bundleRocket(b); commit(); renderGarage(); popPreview();
          if (!info.done) window.App.toast(`👀 Trying on ${b.name}`);
        } },
        info.done ? null
          : canAll ? { label: `Buy all for ${info.price}`, cls: 'btn-green', action: () => buyBundle(b.id) }
          : { label: `Need ${info.short} more`, cls: 'btn-grey', disabled: true }
      ].filter(Boolean)
    });
  }

  function buyBundle(bid) {
    const d = D();
    const b = window.Catalog.bundles.find((x) => x.id === bid);
    const info = bundleInfo(b);
    if (!info.canAfford) return;
    info.left.forEach(({ slot, item }) => {
      spend(item);
      d.unlocked[slot].push(item.id);
      d.wishlist = (d.wishlist || []).filter((w) => w !== `${slot}:${item.id}`);
    });
    draft = bundleRocket(b);
    commit();
    window.App.confetti(info.cosmic ? 260 : 200);
    window.Sound.play('unlock');
    window.App.toast(`${info.cosmic ? '🌌' : '🎁'} You unlocked the whole ${b.name} bundle!`);
    renderGarage();
    renderMenu();
    popPreview();
  }

  /** Buy one piece from inside the bundle popup, then refresh the popup. */
  function bundleBuy(bid, slot, id) {
    if (!buy(slot, id)) return;
    renderGarage();
    renderMenu();
    openBundle(bid);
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

    $('milestones').innerHTML = window.Catalog.milestones.slice().sort((a, b) => a.days - b.days).map((m) => {
      const done = s.longest >= m.days;
      const prog = Math.min(1, s.current / m.days);
      const rewards = m.rewards.map(([slot, id]) => {
        const item = window.Catalog.get(slot, id);
        const icon = item.icon || (Array.isArray(item.emoji) ? item.emoji[0] : item.emoji) || '🎨';
        return `<span class="reward-pill">${slot === 'colour' ? '🎨' : icon} ${item.name}</span>`;
      }).join('');
      return `<div class="milestone ${done ? 'done' : ''}">` +
        `<div class="ms-badge">${done ? '🏆' : '🔒'}<b>${m.days}</b><small>days</small></div>` +
        `<div class="ms-body"><div class="ms-title">${m.title} ${done ? '— unlocked!' : ''}</div>` +
        `<div class="ms-rewards">${rewards}<span class="reward-pill">⭐ +${m.bonus.toLocaleString()}</span>` +
        (m.crystals ? `<span class="reward-pill">💠 +${m.crystals}</span>` : '') +
        (m.shields ? `<span class="reward-pill">🛡️ Shield</span>` : '') + `</div>` +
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
    $('autoWorkOn').checked = st.autoWorking !== false;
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
    renderMenu, renderResults, renderGarage, garageClick, toggleStar, openGoal, goals,
    openBundle, bundleBuy, leaveGarage, tryOnPrompt, discardTryOn,
    renderQuests, questHelp, buyPerk, openCosmic, customDriverPrompt, setCustomDriver, useCustomDriver, deleteCustomDriver, newCustomDriver, renderStreak, moveCalendar, renderStats, renderSettings,
    fmtDuration
  };
})();
