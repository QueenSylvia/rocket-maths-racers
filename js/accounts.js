/*
 * Player accounts stored on this device.
 * Passwords are never stored: only a salted PBKDF2-SHA256 hash. Each account has its own save
 * (see storage.js). The account list keeps a small summary (rocket, points, streak) so the login
 * screen can show everyone's rocket.
 */
(function () {
  'use strict';

  const INDEX_KEY = 'rocketMathsRacers.accounts.v1';
  const SESSION_KEY = 'rocketMathsRacers.session';
  const REMEMBER_KEY = 'rocketMathsRacers.remember';
  const ITERATIONS = 150000;

  function readIndex() {
    try {
      const raw = localStorage.getItem(INDEX_KEY);
      const idx = raw ? JSON.parse(raw) : null;
      if (idx && typeof idx.accounts === 'object') return idx;
    } catch (e) { /* fall through */ }
    return { version: 1, accounts: {} };
  }
  function writeIndex(idx) {
    try { localStorage.setItem(INDEX_KEY, JSON.stringify(idx)); return true; } catch (e) { return false; }
  }

  const toHex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  const fromHex = (hex) => new Uint8Array(hex.match(/.{2}/g).map((h) => parseInt(h, 16)));

  async function hashPassword(password, saltHex, iterations) {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations },
      keyMaterial, 256);
    return toHex(bits);
  }

  function keyFor(username) { return String(username).trim().toLowerCase(); }

  function validateUsername(u) {
    const name = String(u || '').trim();
    if (name.length < 3) return 'Usernames need at least 3 letters.';
    if (name.length > 16) return 'Usernames can be up to 16 letters.';
    if (!/^[A-Za-z0-9 _-]+$/.test(name)) return 'Use only letters, numbers, spaces, - or _.';
    return null;
  }
  function validatePassword(p) {
    if (String(p || '').length < 4) return 'Passwords need at least 4 characters.';
    if (String(p).length > 64) return 'That password is too long.';
    return null;
  }

  // Slow down guessing: after 5 wrong tries, wait 30 seconds.
  const fails = {};

  const Accounts = {
    supported() { return !!(window.crypto && crypto.subtle && window.TextEncoder); },

    list() {
      const idx = readIndex();
      return Object.entries(idx.accounts)
        .map(([key, a]) => Object.assign({ key }, a))
        .sort((a, b) => (b.lastLogin || 0) - (a.lastLogin || 0));
    },

    exists(username) { return !!readIndex().accounts[keyFor(username)]; },

    async create(username, password) {
      const uErr = validateUsername(username); if (uErr) throw new Error(uErr);
      const pErr = validatePassword(password); if (pErr) throw new Error(pErr);
      const idx = readIndex();
      const key = keyFor(username);
      if (idx.accounts[key]) throw new Error('That username is already taken on this device.');
      const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
      const hash = await hashPassword(password, salt, ITERATIONS);
      idx.accounts[key] = { username: String(username).trim(), salt, hash, iterations: ITERATIONS, created: Date.now(), lastLogin: Date.now(), summary: null };
      if (!writeIndex(idx)) throw new Error('This browser is not letting the game save. Try a different browser.');
      return key;
    },

    async verify(username, password) {
      const key = keyFor(username);
      const f = fails[key];
      if (f && f.count >= 5 && Date.now() - f.at < 30000) {
        throw new Error(`Too many tries! Wait ${Math.ceil((30000 - (Date.now() - f.at)) / 1000)} seconds.`);
      }
      const idx = readIndex();
      const acc = idx.accounts[key];
      if (!acc) throw new Error('We couldn\'t find that player.');
      const hash = await hashPassword(password, acc.salt, acc.iterations || ITERATIONS);
      if (hash !== acc.hash) {
        fails[key] = { count: (f && Date.now() - f.at < 30000 ? f.count : 0) + 1, at: Date.now() };
        throw new Error('That password isn\'t right. Try again!');
      }
      delete fails[key];
      acc.lastLogin = Date.now();
      writeIndex(idx);
      return key;
    },

    async setPassword(key, password) {
      const pErr = validatePassword(password); if (pErr) throw new Error(pErr);
      const idx = readIndex();
      const acc = idx.accounts[key];
      if (!acc) throw new Error('We couldn\'t find that player.');
      acc.salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
      acc.iterations = ITERATIONS;
      acc.hash = await hashPassword(password, acc.salt, ITERATIONS);
      writeIndex(idx);
    },

    get(key) { const a = readIndex().accounts[key]; return a ? Object.assign({ key }, a) : null; },

    /** Called after every save so the login screen can show each player's rocket and points. */
    updateSummary(key, data) {
      const idx = readIndex();
      const acc = idx.accounts[key];
      if (!acc) return;
      acc.summary = { name: data.name, rocket: data.rocket, points: data.points, streak: data.streak.current, races: data.totals.races };
      writeIndex(idx);
    },

    // ---- Session ----
    startSession(key, remember) {
      try {
        sessionStorage.setItem(SESSION_KEY, key);
        if (remember) localStorage.setItem(REMEMBER_KEY, key); else localStorage.removeItem(REMEMBER_KEY);
      } catch (e) { /* ignore */ }
    },
    currentSession() {
      let key = null;
      try { key = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(REMEMBER_KEY); } catch (e) { /* ignore */ }
      return key && readIndex().accounts[key] ? key : null;
    },
    endSession() {
      try { sessionStorage.removeItem(SESSION_KEY); localStorage.removeItem(REMEMBER_KEY); } catch (e) { /* ignore */ }
    },

    validateUsername, validatePassword, keyFor
  };

  window.Accounts = Accounts;
})();
