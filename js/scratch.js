/*
 * Working area: a squared-paper pad the player can write on with a finger or stylus during a
 * race, for column addition, carrying, borrowing, times and division. It slides over the race
 * track (so the question and number pad stay in view) and is wiped clean for every question.
 *
 * It opens by itself for questions that need written working (carrying, borrowing, 3-digit,
 * remainders) unless the player turns that off in Settings or closes it during the race.
 */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  let canvas, ctx, panel, btn;
  let open = false;
  let autoOpened = false;   // opened by the game (not the player) for this question
  let userClosed = false;   // the player closed it during this race: stop opening it for them
  let penSeen = false;      // once a stylus is used, ignore palm/finger touches
  let drawing = null;       // { id, x, y }
  let colour = '#23164f';

  /** Questions where written working really helps. */
  function needsWorking(q) {
    if (!q) return false;
    if (q.remainder || q.big) return true;
    return (q.carry || 0) >= 0.5;
  }

  function autoEnabled() {
    const st = window.Store && window.Store.data && window.Store.data.settings;
    return !st || st.autoWorking !== false;
  }

  function resize() {
    if (!canvas) return;
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width === w && canvas.height === h) return;
    canvas.width = w; canvas.height = h;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  }

  function clear() {
    if (!ctx) return;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  function point(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function down(e) {
    if (e.pointerType === 'pen') penSeen = true;
    else if (penSeen && e.pointerType === 'touch') return; // palm resting on the screen
    if (drawing) return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* keep drawing without capture */ }
    const p = point(e);
    drawing = { id: e.pointerId, x: p.x, y: p.y };
    const eraser = colour === 'erase';
    ctx.globalCompositeOperation = eraser ? 'destination-out' : 'source-over';
    ctx.strokeStyle = eraser ? '#000' : colour;
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineWidth = eraser ? 22 : (e.pointerType === 'pen' ? 2.6 : 3.4);
    ctx.beginPath(); ctx.arc(p.x, p.y, ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill();
  }

  function move(e) {
    if (!drawing || e.pointerId !== drawing.id) return;
    e.preventDefault();
    const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of events) {
      const p = point(ev);
      if (e.pointerType === 'pen' && ev.pressure) ctx.lineWidth = colour === 'erase' ? 22 : 1.6 + ev.pressure * 2.6;
      ctx.beginPath(); ctx.moveTo(drawing.x, drawing.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      drawing.x = p.x; drawing.y = p.y;
    }
  }

  function up(e) { if (drawing && e.pointerId === drawing.id) drawing = null; }

  function setColour(c) {
    colour = c;
    panel.querySelectorAll('[data-pen]').forEach((b) => b.classList.toggle('active', b.dataset.pen === c));
  }

  function show(byGame) {
    if (!panel) return;
    open = true;
    autoOpened = !!byGame;
    panel.classList.add('open');
    if ($('track')) $('track').classList.add('working');
    btn.classList.add('active');
    btn.setAttribute('aria-pressed', 'true');
    requestAnimationFrame(resize);
  }

  function hide(byPlayer) {
    if (!panel) return;
    if (byPlayer && autoOpened) userClosed = true;
    open = false;
    autoOpened = false;
    drawing = null;
    panel.classList.remove('open');
    if ($('track')) $('track').classList.remove('working');
    btn.classList.remove('active');
    btn.setAttribute('aria-pressed', 'false');
  }

  const Scratch = {
    init() {
      panel = $('workPad'); canvas = $('workCanvas'); btn = $('workBtn');
      if (!panel || !canvas || !btn) return;
      ctx = canvas.getContext('2d');
      canvas.addEventListener('pointerdown', down);
      canvas.addEventListener('pointermove', move);
      canvas.addEventListener('pointerup', up);
      canvas.addEventListener('pointercancel', up);
      canvas.addEventListener('lostpointercapture', up);
      window.addEventListener('resize', () => { if (open) { resize(); clear(); } });
      btn.addEventListener('click', () => { window.Sound && window.Sound.play('click'); open ? hide(true) : show(false); });
      panel.addEventListener('click', (e) => {
        const t = e.target.closest('button');
        if (!t) return;
        if (t.dataset.pen) setColour(t.dataset.pen);
        else if (t.dataset.work === 'clear') clear();
        else if (t.dataset.work === 'close') hide(true);
      });
    },

    /** A new race: forget that the player closed the pad last time. */
    reset() { userClosed = false; hide(false); clear(); setColour('#23164f'); },

    /** A new question: wipe the pad, copy the question onto it and open/close it as needed. */
    onQuestion(q) {
      if (!panel) return;
      clear();
      $('workQ').textContent = q ? q.text : '';
      const want = needsWorking(q) && autoEnabled() && !userClosed;
      if (want && !open) show(true);
      else if (!want && open && autoOpened) hide(false);
      btn.classList.toggle('suggest', needsWorking(q) && !open);
    },

    hide() { hide(false); },
    isOpen: () => open,
    needsWorking
  };

  window.Scratch = Scratch;
})();
