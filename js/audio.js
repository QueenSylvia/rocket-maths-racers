/* All sounds are synthesised live with the Web Audio API — no audio files needed. */
(function () {
  'use strict';

  let ctx = null, master, sfxBus, musicBus;
  let engine = null;
  let music = { timer: null, step: 0, nextTime: 0, mode: 'menu', playing: false };
  let settings = { sfxVol: 0.8, musicVol: 0.45, sfxOn: true, musicOn: true };
  let noiseBuffer = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.connect(master);
    applyVolumes();
    // White noise buffer for whooshes and engine rumble
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return true;
  }

  function applyVolumes() {
    if (!ctx) return;
    const t = ctx.currentTime;
    sfxBus.gain.setTargetAtTime(settings.sfxOn ? settings.sfxVol : 0, t, 0.02);
    musicBus.gain.setTargetAtTime(settings.musicOn ? settings.musicVol * 0.5 : 0, t, 0.05);
  }

  function tone(freq, start, dur, opts) {
    opts = opts || {};
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = opts.type || 'sine';
    o.frequency.setValueAtTime(freq, start);
    if (opts.slideTo) o.frequency.exponentialRampToValueAtTime(opts.slideTo, start + dur);
    const vol = opts.vol == null ? 0.3 : opts.vol;
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + (opts.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g); g.connect(opts.bus || sfxBus);
    o.start(start); o.stop(start + dur + 0.05);
  }

  function noise(start, dur, opts) {
    opts = opts || {};
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = opts.filter || 'bandpass';
    f.frequency.setValueAtTime(opts.from || 400, start);
    f.frequency.exponentialRampToValueAtTime(opts.to || 3000, start + dur);
    f.Q.value = opts.q || 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(opts.vol || 0.3, start + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(f); f.connect(g); g.connect(sfxBus);
    src.start(start); src.stop(start + dur + 0.05);
  }

  const N = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI note → Hz

  const effects = {
    click(t) { tone(880, t, 0.06, { type: 'triangle', vol: 0.15 }); },
    tick(t) { tone(660, t, 0.12, { type: 'square', vol: 0.12 }); },
    countdown(t) { tone(N(72), t, 0.25, { type: 'square', vol: 0.18 }); },
    go(t) {
      tone(N(79), t, 0.5, { type: 'square', vol: 0.2 });
      tone(N(84), t + 0.05, 0.5, { type: 'triangle', vol: 0.2 });
      noise(t, 0.8, { from: 200, to: 4000, vol: 0.25 });
    },
    correct(t) {
      tone(N(76), t, 0.12, { type: 'triangle', vol: 0.25 });
      tone(N(81), t + 0.08, 0.12, { type: 'triangle', vol: 0.25 });
      tone(N(88), t + 0.16, 0.22, { type: 'triangle', vol: 0.25 });
    },
    incorrect(t) {
      tone(N(60), t, 0.18, { type: 'sine', vol: 0.22 });
      tone(N(55), t + 0.15, 0.3, { type: 'sine', vol: 0.2 });
    },
    boost(t) {
      noise(t, 0.45, { from: 300, to: 5000, vol: 0.22, q: 2 });
      tone(200, t, 0.4, { type: 'sawtooth', slideTo: 900, vol: 0.06 });
    },
    superBoost(t) {
      noise(t, 0.6, { from: 200, to: 7000, vol: 0.28, q: 2 });
      tone(180, t, 0.55, { type: 'sawtooth', slideTo: 1400, vol: 0.08 });
    },
    finish(t) {
      [72, 76, 79, 84].forEach((n, i) => tone(N(n), t + i * 0.12, 0.3, { type: 'square', vol: 0.15 }));
      tone(N(88), t + 0.5, 0.7, { type: 'triangle', vol: 0.22 });
    },
    win(t) {
      const seq = [72, 72, 72, 76, 79, 79, 84];
      seq.forEach((n, i) => tone(N(n), t + i * 0.13, 0.25, { type: 'square', vol: 0.14 }));
      tone(N(88), t + seq.length * 0.13, 0.9, { type: 'triangle', vol: 0.22 });
    },
    unlock(t) {
      [84, 88, 91, 96, 100].forEach((n, i) => tone(N(n), t + i * 0.07, 0.35, { type: 'sine', vol: 0.16 }));
    },
    levelUp(t) {
      [72, 79, 84].forEach((n, i) => tone(N(n), t + i * 0.09, 0.2, { type: 'triangle', vol: 0.15 }));
    },
    error(t) { tone(220, t, 0.15, { type: 'square', vol: 0.08 }); }
  };

  // --- Background music: a gentle looping chiptune, scheduled ahead of time ---
  const PROG = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]; // C Am F G
  function scheduleMusic() {
    const race = music.mode === 'race';
    const stepDur = race ? 0.14 : 0.2;
    while (music.nextTime < ctx.currentTime + 0.4) {
      const s = music.step;
      const bar = Math.floor(s / 16) % PROG.length;
      const chord = PROG[bar];
      const pos = s % 16;
      // arpeggio
      const arpNote = chord[pos % 3] + (pos % 8 >= 4 ? 12 : 0) + 12;
      tone(N(arpNote), music.nextTime, stepDur * 0.9, { type: 'triangle', vol: 0.09, bus: musicBus });
      // bass on beats
      if (pos % 4 === 0) tone(N(chord[0] - 24), music.nextTime, stepDur * 3, { type: 'sine', vol: 0.18, bus: musicBus });
      // little melody sparkle
      if (race && pos % 8 === 6) tone(N(chord[2] + 24), music.nextTime, stepDur, { type: 'square', vol: 0.03, bus: musicBus });
      music.nextTime += stepDur;
      music.step++;
    }
  }

  const Sound = {
    unlock() { return ensure(); },

    configure(s) {
      settings = Object.assign(settings, s);
      applyVolumes();
      if (ctx && settings.musicOn && settings.musicVol > 0) this.startMusic(music.mode);
    },

    play(name) {
      if (!settings.sfxOn || !ensure()) return;
      const fn = effects[name];
      if (fn) fn(ctx.currentTime + 0.01);
    },

    startMusic(mode) {
      music.mode = mode || music.mode;
      if (!ensure() || music.playing) return;
      music.playing = true;
      music.nextTime = ctx.currentTime + 0.1;
      music.timer = setInterval(scheduleMusic, 100);
    },

    setMusicMode(mode) { music.mode = mode; },

    stopMusic() {
      clearInterval(music.timer);
      music.playing = false;
    },

    engineStart() {
      if (!ensure() || engine) return;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer; src.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 350;
      const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 55;
      const oscLp = ctx.createBiquadFilter(); oscLp.type = 'lowpass'; oscLp.frequency.value = 200;
      const g = ctx.createGain(); g.gain.value = 0.0001;
      src.connect(lp); lp.connect(g);
      osc.connect(oscLp); oscLp.connect(g);
      g.connect(sfxBus);
      src.start(); osc.start();
      g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.6);
      engine = { src, osc, lp, g };
    },

    engineBoost(strength) {
      if (!engine) return;
      const t = ctx.currentTime;
      const peak = 350 + 1400 * (strength || 0.5);
      engine.lp.frequency.cancelScheduledValues(t);
      engine.lp.frequency.setValueAtTime(engine.lp.frequency.value, t);
      engine.lp.frequency.linearRampToValueAtTime(peak, t + 0.15);
      engine.lp.frequency.linearRampToValueAtTime(350, t + 1.2);
      engine.osc.frequency.cancelScheduledValues(t);
      engine.osc.frequency.setValueAtTime(55, t);
      engine.osc.frequency.linearRampToValueAtTime(55 + 50 * (strength || 0.5), t + 0.15);
      engine.osc.frequency.linearRampToValueAtTime(55, t + 1.2);
    },

    engineStop() {
      if (!engine) return;
      const e = engine; engine = null;
      const t = ctx.currentTime;
      e.g.gain.cancelScheduledValues(t);
      e.g.gain.setValueAtTime(Math.max(e.g.gain.value, 0.0001), t);
      e.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      setTimeout(() => { try { e.src.stop(); e.osc.stop(); } catch (err) { /* already stopped */ } }, 700);
    }
  };

  window.Sound = Sound;
})();
