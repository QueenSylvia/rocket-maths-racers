/* Login / sign-up screen: pick a player, enter a password, or create a new racer. */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const esc = (s) => window.Race.escapeHtml(s);
  let selected = null;   // account key being logged into
  let busy = false;

  function view(which) {
    $('loginPick').hidden = which !== 'pick';
    $('loginForm').hidden = which !== 'login';
    $('signupForm').hidden = which !== 'signup';
    window.scrollTo(0, 0);
  }

  function renderPick() {
    const list = window.Accounts.list();
    if (!list.length) { openSignup(true); return; }
    $('profileGrid').innerHTML = list.map((a) => {
      const s = a.summary || {};
      const rocket = s.rocket || { colour: 'red', decoration: 'none', driver: 'astronaut', trail: 'smoke' };
      return `<button class="profile-card" data-profile="${esc(a.key)}">` +
        `<div class="profile-rocket">${window.RocketArt.render(rocket, { trail: false })}</div>` +
        `<span class="profile-name">${esc(a.username)}</span>` +
        `<span class="profile-meta">⭐ ${s.points || 0} · 🔥 ${s.streak || 0}</span></button>`;
    }).join('') +
      `<button class="profile-card profile-new" data-action="new-player"><span class="profile-plus">➕</span><span class="profile-name">New player</span></button>`;
    view('pick');
  }

  function openLogin(key) {
    const acc = window.Accounts.get(key);
    if (!acc) { renderPick(); return; }
    selected = key;
    const s = acc.summary || {};
    $('loginRocket').innerHTML = window.RocketArt.render(s.rocket || { colour: 'red', decoration: 'none', driver: 'astronaut', trail: 'smoke' });
    $('loginName').textContent = acc.username;
    $('loginUser').value = acc.username;
    $('loginPass').value = '';
    $('loginError').textContent = '';
    view('login');
    setTimeout(() => $('loginPass').focus(), 50);
  }

  function openSignup(firstEver) {
    $('signupBack').hidden = !!firstEver;
    $('signupUser').value = '';
    $('signupPass').value = '';
    $('signupPass2').value = '';
    $('signupError').textContent = '';
    const legacy = window.Store.hasLegacy();
    $('legacyRow').hidden = !legacy;
    if (legacy) {
      const l = window.Store.legacySummary() || {};
      $('legacyText').textContent = `Bring in the progress already saved on this device${l.name ? ` (${l.name}, ⭐ ${l.points || 0})` : ''}`;
      $('signupLegacy').checked = true;
    }
    view('signup');
    setTimeout(() => $('signupUser').focus(), 50);
  }

  /** Load a player's save and go to the main menu. */
  function enter(key, opts) {
    opts = opts || {};
    const acc = window.Accounts.get(key);
    window.Store.useAccount(key);
    if (opts.claimLegacy) window.Store.claimLegacy();
    if (!window.Store.data.name) window.Store.data.name = acc ? acc.username : 'Space Cadet';
    window.Store.save();
    window.App.applySettings();
    window.App.show('menu');
    if (opts.welcome) window.App.toast(opts.welcome);
  }

  async function submitLogin(e) {
    e.preventDefault();
    if (busy || !selected) return;
    busy = true;
    $('loginError').textContent = '';
    try {
      const key = await window.Accounts.verify($('loginUser').value, $('loginPass').value);
      window.Accounts.startSession(key, $('loginRemember').checked);
      window.Sound.play('levelUp');
      enter(key, { welcome: `👋 Welcome back, ${esc(window.Accounts.get(key).username)}!` });
    } catch (err) {
      $('loginError').textContent = err.message;
      window.Sound.play('error');
      const f = $('loginForm');
      f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
    } finally { busy = false; }
  }

  async function submitSignup(e) {
    e.preventDefault();
    if (busy) return;
    const user = $('signupUser').value.trim();
    const p1 = $('signupPass').value, p2 = $('signupPass2').value;
    const err = window.Accounts.validateUsername(user) || window.Accounts.validatePassword(p1) ||
      (p1 !== p2 ? 'The two passwords don\'t match.' : null) ||
      (window.Accounts.exists(user) ? 'That username is already taken on this device.' : null);
    if (err) { $('signupError').textContent = err; window.Sound.play('error'); return; }
    busy = true;
    try {
      const key = await window.Accounts.create(user, p1);
      window.Accounts.startSession(key, $('signupRemember').checked);
      const claim = !$('legacyRow').hidden && $('signupLegacy').checked;
      window.Sound.play('unlock');
      window.App.confetti(80);
      enter(key, { claimLegacy: claim, welcome: claim ? '🎉 Account created — your progress came with you!' : `🎉 Welcome to the race, ${esc(user)}!` });
      if (claim) window.Store.data.name = user, window.Store.save();
    } catch (ex) {
      $('signupError').textContent = ex.message;
    } finally { busy = false; }
  }

  /** Forgotten password: a grown-up check, then choose a new one. Progress is kept. */
  function forgot() {
    if (!selected) return;
    const a = 12 + Math.floor(Math.random() * 8), b = 13 + Math.floor(Math.random() * 7);
    window.App.modal({
      title: '🔑 Forgot your password?',
      html: '<p>Ask a grown-up to help! Grown-up check:</p>' +
        `<p class="gate-q">What is <b>${a} × ${b}</b>?</p>` +
        '<input type="text" id="gateAnswer" inputmode="numeric" autocomplete="off" placeholder="Answer">' +
        '<input type="password" id="gatePass" autocomplete="new-password" placeholder="New password" maxlength="64">' +
        '<p class="form-error" id="gateError"></p>',
      buttons: [
        { label: 'Cancel', cls: 'btn-grey' },
        { label: 'Set new password', cls: 'btn-green', keepOpen: true, action: async () => {
          if (Number($('gateAnswer').value) !== a * b) { $('gateError').textContent = 'That answer isn\'t right.'; return; }
          try {
            await window.Accounts.setPassword(selected, $('gatePass').value);
            window.App.closeModal();
            window.App.toast('✔ New password saved! Log in with it now.');
          } catch (ex) { $('gateError').textContent = ex.message; }
        } }
      ]
    });
  }

  function changePassword() {
    const key = window.Store.account();
    if (!key) return;
    window.App.modal({
      title: '🔑 Change password',
      html: '<input type="password" id="cpOld" autocomplete="current-password" placeholder="Current password" maxlength="64">' +
        '<input type="password" id="cpNew" autocomplete="new-password" placeholder="New password" maxlength="64">' +
        '<input type="password" id="cpNew2" autocomplete="new-password" placeholder="New password again" maxlength="64">' +
        '<p class="form-error" id="cpError"></p>',
      buttons: [
        { label: 'Cancel', cls: 'btn-grey' },
        { label: 'Save', cls: 'btn-green', keepOpen: true, action: async () => {
          const acc = window.Accounts.get(key);
          if ($('cpNew').value !== $('cpNew2').value) { $('cpError').textContent = 'The new passwords don\'t match.'; return; }
          try {
            await window.Accounts.verify(acc.username, $('cpOld').value);
            await window.Accounts.setPassword(key, $('cpNew').value);
            window.App.closeModal();
            window.App.toast('✔ Password changed!');
          } catch (ex) { $('cpError').textContent = ex.message; }
        } }
      ]
    });
  }

  function logout() {
    if (window.Race.active()) window.Race.abort();
    window.Store.logout();
    window.Accounts.endSession();
    window.App.applySettings();
    selected = null;
    window.App.show('login');
  }

  const Login = {
    start() {
      if (!window.Accounts.supported()) {
        $('profileGrid').innerHTML = '<p class="form-error">This browser can\'t keep passwords safe. Please open the game in an up-to-date browser (Chrome, Safari, Edge or Firefox) using its https:// web address.</p>';
        view('pick');
        window.App.show('login');
        return;
      }
      const key = window.Accounts.currentSession();
      if (key) enter(key);
      else window.App.show('login');
    },
    render() { selected = null; renderPick(); },
    enter, logout, changePassword,

    /** Handles clicks on login-screen controls. Returns true if handled. */
    handleClick(t) {
      if (t.dataset.profile) { window.Sound.play('click'); openLogin(t.dataset.profile); return true; }
      switch (t.dataset.action) {
        case 'new-player': window.Sound.play('click'); openSignup(false); return true;
        case 'login-back': window.Sound.play('click'); renderPick(); return true;
        case 'forgot-pw': forgot(); return true;
        case 'toggle-pw': {
          const inp = $(t.dataset.target);
          inp.type = inp.type === 'password' ? 'text' : 'password';
          t.textContent = inp.type === 'password' ? '👁️' : '🙈';
          return true;
        }
        default: return false;
      }
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    $('loginForm').addEventListener('submit', submitLogin);
    $('signupForm').addEventListener('submit', submitSignup);
  });

  window.Login = Login;
})();
