/* Draws a cartoon rocket (pointing right) as inline SVG from a customisation object. */
(function () {
  'use strict';

  let uid = 0;
  const BODY = 'M18 18 H88 Q118 34 88 50 H18 Q12 34 18 18 Z';

  function starPath(cx, cy, r) {
    let d = '';
    for (let i = 0; i < 10; i++) {
      const rad = (Math.PI / 5) * i - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.45;
      d += (i === 0 ? 'M' : 'L') + (cx + rr * Math.cos(rad)).toFixed(1) + ' ' + (cy + rr * Math.sin(rad)).toFixed(1);
    }
    return d + 'Z';
  }

  function emoji(ch, x, y, size) {
    return `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" dominant-baseline="central">${ch}</text>`;
  }

  function animOn() { return !document.body.classList.contains('no-anim'); }

  /** Build the body paint (solid, gradient, two-tone split, stripes, swirling) and return {fill, defs}. */
  function bodyPaint(col, id) {
    if (col.split) {
      const [a, b] = col.split;
      return {
        fill: `url(#${id}g)`,
        defs: `<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${b}"/></linearGradient>`
      };
    }
    if (col.bands) {
      const n = col.bands.length;
      const stops = col.bands.map((c, i) => `<stop offset="${i / n}" stop-color="${c}"/><stop offset="${(i + 1) / n}" stop-color="${c}"/>`).join('');
      return {
        fill: `url(#${id}g)`,
        defs: `<linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${5 * n}" y2="${3 * n}" spreadMethod="repeat">${stops}</linearGradient>`
      };
    }
    if (col.gradient) {
      const stops = col.gradient.map((c, i) => `<stop offset="${(i / (col.gradient.length - 1)) * 100}%" stop-color="${c}"/>`).join('');
      const anim = col.anim && animOn()
        ? `<animateTransform attributeName="gradientTransform" type="rotate" values="0 .5 .5;360 .5 .5" dur="5s" repeatCount="indefinite"/>`
        : '';
      return { fill: `url(#${id}g)`, defs: `<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1">${stops}${anim}</linearGradient>` };
    }
    return { fill: col.body, defs: '' };
  }

  // Decorations painted onto the body (clipped to the body shape)
  function bodyDecoration(id, accent) {
    switch (id) {
      case 'stripes':
        return `<rect x="34" y="14" width="6" height="40" fill="${accent}" opacity=".9"/><rect x="44" y="14" width="4" height="40" fill="${accent}" opacity=".9"/>`;
      case 'stars':
        return `<path d="${starPath(32, 26, 5)}" fill="#fff59d"/><path d="${starPath(44, 40, 4)}" fill="#fff"/><path d="${starPath(84, 28, 3.5)}" fill="#fff59d"/><path d="${starPath(26, 39, 3)}" fill="#fff"/>`;
      case 'dots':
        return `<circle cx="28" cy="25" r="3.5" fill="${accent}"/><circle cx="40" cy="36" r="4" fill="${accent}"/><circle cx="48" cy="23" r="3" fill="${accent}"/><circle cx="84" cy="36" r="3" fill="${accent}"/><circle cx="26" cy="40" r="2.5" fill="${accent}"/>`;
      case 'flames':
        return `<path d="M18 46 Q30 40 30 34 Q36 40 40 36 Q44 42 50 38 Q54 44 60 46 Z" fill="#ff7b00"/><path d="M18 46 Q28 43 30 39 Q35 43 40 41 Q46 45 52 46 Z" fill="#ffd23f"/>`;
      case 'lightning':
        return `<path d="M26 20 L42 20 L35 30 L46 30 L28 48 L33 35 L24 35 Z" fill="#ffe14d" stroke="#ff9f1c" stroke-width="1.2"/>`;
      case 'zigzag':
        return `<polyline points="16,42 24,36 32,42 40,36 48,42 56,36 64,42 72,36 80,42 88,36" fill="none" stroke="${accent}" stroke-width="3.5" stroke-linejoin="round"/>` +
               `<polyline points="16,26 24,20 32,26 40,20 48,26" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round" opacity=".8"/>`;
      case 'checker': {
        let s = '';
        for (let c = 0; c < 4; c++) for (let r = 0; r < 8; r++) {
          s += `<rect x="${22 + c * 4}" y="${16 + r * 4.5}" width="4" height="4.5" fill="${(c + r) % 2 === 0 ? '#111' : '#fff'}"/>`;
        }
        return s;
      }
      case 'eyes':
        return `<circle cx="86" cy="27" r="5" fill="#fff" stroke="#222" stroke-width="1"/><circle cx="87.5" cy="28" r="2.4" fill="#111"/>` +
               `<circle cx="96" cy="30" r="4" fill="#fff" stroke="#222" stroke-width="1"/><circle cx="97" cy="31" r="2" fill="#111"/>` +
               `<path d="M84 41 Q91 46 98 40" stroke="#222" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
      case 'hexes': {
        let h = '';
        for (let row = 0; row < 5; row++) for (let col = 0; col < 12; col++) {
          const cx = 16 + col * 7.5 + (row % 2 ? 3.75 : 0), cy = 16 + row * 7;
          const pts = [0, 60, 120, 180, 240, 300].map((a) => `${(cx + 4 * Math.cos(a * Math.PI / 180)).toFixed(1)},${(cy + 4 * Math.sin(a * Math.PI / 180)).toFixed(1)}`).join(' ');
          h += `<polygon points="${pts}" fill="none" stroke="${accent}" stroke-width="1.1" opacity=".55"/>`;
        }
        return h;
      }
      case 'circuit':
        return `<g stroke="#39ff88" stroke-width="1.3" fill="none" opacity=".9" class="glow-line">` +
          `<path d="M14 24 H30 V30 H44"/><path d="M14 40 H26 V46 H50 V40"/><path d="M36 18 V24 H52 V30"/><path d="M80 20 H84 V27"/><path d="M56 46 H72 V42 H82"/><path d="M44 36 H52"/></g>` +
          `<g fill="#39ff88">${[[44, 30], [50, 40], [52, 30], [84, 27], [82, 42], [44, 36], [52, 36]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8"/>`).join('')}</g>` +
          `<rect x="38" y="32.5" width="7" height="5" rx="1" fill="#0d3b26" stroke="#39ff88" stroke-width=".8"/>`;
      case 'scales': {
        let sc = '';
        for (let row = 0; row < 6; row++) for (let col = 0; col < 13; col++) {
          const x = 14 + col * 6 + (row % 2 ? 3 : 0), y = 18 + row * 6;
          sc += `<path d="M${x} ${y} a3.2 3.2 0 0 0 6.4 0" fill="rgba(0,0,0,.14)" stroke="${accent}" stroke-width=".9" opacity=".75"/>`;
        }
        return sc;
      }
      case 'cracks':
        return `<g fill="none" stroke-linecap="round" stroke-linejoin="round" class="lava-glow">` +
          `<path d="M14 26 L24 30 L30 24 L40 32 L46 28 L56 36" stroke="#ff6d00" stroke-width="2.4"/>` +
          `<path d="M20 46 L30 40 L36 44 L48 38" stroke="#ff6d00" stroke-width="2"/>` +
          `<path d="M72 20 L78 28 L86 24" stroke="#ff6d00" stroke-width="1.8"/>` +
          `<path d="M14 26 L24 30 L30 24 L40 32 L46 28 L56 36 M20 46 L30 40 L36 44 L48 38 M72 20 L78 28 L86 24" stroke="#ffe14d" stroke-width=".8"/></g>`;
      case 'racingNumber':
        return `<circle cx="40" cy="34" r="9" fill="#fff" stroke="${accent}" stroke-width="2"/>` +
          `<text x="40" y="34.5" font-size="12" font-weight="900" font-family="Arial, sans-serif" text-anchor="middle" dominant-baseline="central" fill="#1a1a2e">1</text>`;
      case 'starBadge':
        return `<circle cx="40" cy="34" r="9.5" fill="#ffd23f" stroke="#b37400" stroke-width="1.5"/>` +
          `<circle cx="40" cy="34" r="7" fill="none" stroke="#fff3b0" stroke-width="1" stroke-dasharray="2 1.5"/>` +
          `<path d="${starPath(40, 34, 5.5)}" fill="#ff8f00" stroke="#fff3b0" stroke-width=".6"/>`;
      case 'sharkTeeth':
        return `<path d="M88 37 Q101 42 114 35 Q110 47 98 48.5 Q90 48 88 44 Z" fill="#5a0010" stroke="#222" stroke-width="1.2" stroke-linejoin="round"/>` +
          `<path d="M89 37.4 L92 42 L95 38.6 L98 43 L101 39.6 L104 43 L107 38.8 L109.5 41.5 L112 36.4 Z" fill="#fff" stroke="#333" stroke-width=".7" stroke-linejoin="round"/>` +
          `<path d="M91 47.5 L94 44 L97 48.3 Z M99 48.3 L102 44.3 L105 47.6 Z" fill="#fff" stroke="#333" stroke-width=".6"/>`;
      case 'heart': return emoji('💖', 40, 32, 13);
      case 'smiley': return emoji('😊', 40, 32, 13);
      case 'planet': return emoji('🪐', 40, 32, 14);
      case 'music': return emoji('🎵', 32, 30, 11) + emoji('🎶', 46, 38, 11);
      case 'flower': return emoji('🌸', 30, 27, 10) + emoji('🌼', 44, 39, 10) + emoji('🌸', 82, 36, 8);
      case 'gem': return emoji('💎', 40, 32, 14);
      case 'medal': return emoji('🏅', 40, 33, 13);
      default: return '';
    }
  }

  // Accessories drawn behind the body
  function accessoryBack(id, accent) {
    switch (id) {
      case 'wings':
        return `<path d="M40 30 L58 30 L44 4 Q40 0 37 6 Z" fill="#e8f4ff" stroke="#9ec9f5" stroke-width="1.5"/>` +
               `<path d="M40 38 L58 38 L44 62 Q40 66 37 60 Z" fill="#e8f4ff" stroke="#9ec9f5" stroke-width="1.5"/>`;
      case 'dragonWings':
        return `<g class="flap-top"><path d="M36 22 Q38 -6 64 -4 Q60 2 66 4 Q60 8 68 12 Q60 14 64 20 Z" fill="#6a1b9a" stroke="#ffd23f" stroke-width="1.5"/>` +
               `<path d="M44 18 Q48 4 58 0 M50 20 Q56 8 62 8" stroke="#ce93d8" stroke-width="1.2" fill="none"/></g>` +
               `<g class="flap-bottom"><path d="M36 46 Q38 74 64 72 Q60 66 66 64 Q60 60 68 56 Q60 54 64 48 Z" fill="#6a1b9a" stroke="#ffd23f" stroke-width="1.5"/>` +
               `<path d="M44 50 Q48 64 58 68 M50 48 Q56 60 62 60" stroke="#ce93d8" stroke-width="1.2" fill="none"/></g>`;
      case 'catEars':
        return `<path d="M54 20 L58 6 L66 19 Z" fill="${accent}" stroke="rgba(0,0,0,.3)" stroke-width="1.2"/><path d="M57 18 L58.5 10 L63 18 Z" fill="#ffb3c7"/>` +
               `<path d="M68 19 L76 6 L80 20 Z" fill="${accent}" stroke="rgba(0,0,0,.3)" stroke-width="1.2"/><path d="M71 18 L75.5 10 L77 18 Z" fill="#ffb3c7"/>`;
      case 'angelWings': {
        const feathers = (dir) => [0, 1, 2, 3].map((i) => {
          const y0 = dir < 0 ? 22 : 46, len = 22 - i * 3.5, x = 36 + i * 6;
          return `<path d="M${x} ${y0} Q${x - 6} ${y0 + dir * len * 0.6} ${x + 2} ${y0 + dir * len} Q${x + 8} ${y0 + dir * len * 0.5} ${x + 8} ${y0} Z" fill="#ffffff" stroke="#c9d8ff" stroke-width="1"/>`;
        }).join('');
        return `<g class="flap-top">${feathers(-1)}</g><g class="flap-bottom">${feathers(1)}</g>`;
      }
      case 'butterflyWings':
        return `<g class="flap-top"><path d="M54 20 Q38 -6 62 -2 Q80 2 68 20 Z" fill="#ff70a6" stroke="#5a189a" stroke-width="1.5"/>` +
          `<path d="M68 20 Q80 2 92 8 Q96 17 80 20 Z" fill="#ffd23f" stroke="#5a189a" stroke-width="1.3"/>` +
          `<circle cx="59" cy="7" r="3.4" fill="#fff" opacity=".9"/><circle cx="83" cy="12" r="2" fill="#fff" opacity=".9"/><circle cx="64" cy="13" r="1.6" fill="#5a189a"/></g>` +
          `<g class="flap-bottom"><path d="M54 48 Q38 74 62 70 Q80 66 68 48 Z" fill="#ff70a6" stroke="#5a189a" stroke-width="1.5"/>` +
          `<path d="M68 48 Q80 66 92 60 Q96 51 80 48 Z" fill="#ffd23f" stroke="#5a189a" stroke-width="1.3"/>` +
          `<circle cx="59" cy="61" r="3.4" fill="#fff" opacity=".9"/><circle cx="83" cy="56" r="2" fill="#fff" opacity=".9"/><circle cx="64" cy="55" r="1.6" fill="#5a189a"/></g>`;
      case 'vikingHorns':
        return `<path d="M58 21 Q48 16 46 4 Q53 10 61 17 Z" fill="#fff3d6" stroke="#8d6e63" stroke-width="1.3"/>` +
          `<path d="M74 21 Q84 16 86 4 Q79 10 71 17 Z" fill="#fff3d6" stroke="#8d6e63" stroke-width="1.3"/>` +
          `<path d="M55 21 Q66 10 77 21 Z" fill="#9e9e9e" stroke="#555" stroke-width="1.2"/><rect x="54" y="19" width="24" height="3" rx="1.5" fill="#ffd23f" stroke="#8d6e63" stroke-width=".8"/>`;
      case 'bunnyEars':
        return `<ellipse cx="60" cy="8" rx="4.5" ry="12" transform="rotate(-12 60 8)" fill="#fff" stroke="#ddd"/><ellipse cx="60" cy="9" rx="2" ry="8" transform="rotate(-12 60 9)" fill="#ffb3c7"/>` +
               `<ellipse cx="73" cy="8" rx="4.5" ry="12" transform="rotate(14 73 8)" fill="#fff" stroke="#ddd"/><ellipse cx="73" cy="9" rx="2" ry="8" transform="rotate(14 73 9)" fill="#ffb3c7"/>`;
      default: return '';
    }
  }

  // Accessories drawn in front of the body
  function accessoryFront(id) {
    switch (id) {
      case 'boosters':
        return `<g class="booster-flame"><path d="M50 50 Q36 52 50 56 Z" fill="#ff7b00"/><path d="M50 12 Q36 14 50 18 Z" fill="#ff7b00"/></g>` +
               `<rect x="50" y="47" width="26" height="10" rx="5" fill="#cfd8dc" stroke="#607d8b" stroke-width="1.5"/><rect x="70" y="47" width="6" height="10" rx="3" fill="#ff3b5c"/>` +
               `<rect x="50" y="11" width="26" height="10" rx="5" fill="#cfd8dc" stroke="#607d8b" stroke-width="1.5"/><rect x="70" y="11" width="6" height="10" rx="3" fill="#ff3b5c"/>`;
      case 'antenna':
        return `<line x1="74" y1="20" x2="80" y2="5" stroke="#555" stroke-width="2" stroke-linecap="round"/><circle cx="80" cy="5" r="3.5" fill="#ff3b6b" class="blink"/>`;
      case 'crown': return emoji('👑', 66, 13, 13);
      case 'topHat': return emoji('🎩', 66, 11, 15);
      case 'unicornHorn':
        return `<path d="M101 30 L124 33 L101 38 Z" fill="#ffe082" stroke="#ffb300" stroke-width="1.2"/>` +
               `<path d="M106 31 L105 37 M111 32 L110 36 M116 32.5 L115.5 35" stroke="#ff8ac2" stroke-width="1.5"/>`;
      case 'propeller':
        return `<line x1="66" y1="20" x2="66" y2="10" stroke="#555" stroke-width="2.5"/>` +
               `<g class="prop"><ellipse cx="60" cy="9" rx="7" ry="2.6" fill="#ff3b5c"/><ellipse cx="72" cy="9" rx="7" ry="2.6" fill="#3fa9ff"/></g>` +
               `<circle cx="66" cy="9" r="2.5" fill="#ffd23f"/>`;
      case 'halo':
        return `<ellipse cx="66" cy="8" rx="12" ry="3.5" fill="none" stroke="#fff59d" stroke-width="3" class="halo"/>`;
      case 'wizardHat':
        return `<path d="M54 21 Q63 16 78 21 L72 3 Q71 -1 68 1 L62 6 Z" fill="#5a189a" stroke="#ffd23f" stroke-width="1.2"/>` +
          `<path d="M52 21 Q66 15 80 21 Q66 25 52 21 Z" fill="#7b2ff7" stroke="#ffd23f" stroke-width="1"/>` +
          `<path d="${starPath(67, 12, 2.6)}" fill="#ffd23f"/><path d="${starPath(73, 7, 1.6)}" fill="#fff59d"/><circle cx="62" cy="16" r="1" fill="#fff59d"/>`;
      case 'drill':
        return `<g><path d="M103 26 L126 34 L103 42 Z" fill="#b0bec5" stroke="#455a64" stroke-width="1.2"/>` +
          `<g class="drill-spin"><path d="M106 28 L109 40 M111 29.5 L114 38.5 M116 31 L118.5 37 M121 32.5 L122.5 35.5" stroke="#455a64" stroke-width="1.4"/></g>` +
          `<path d="M103 26 L126 34" stroke="#eceff1" stroke-width="1" opacity=".8"/></g>`;
      case 'moonBuddy': {
        const moon = '<circle r="7" fill="#fff8e1" stroke="#bcaaa4" stroke-width="1.2"/><circle cx="-3" cy="-3.2" r="1.6" fill="#e0d6c8"/><circle cx="3.4" cy="3" r="1.2" fill="#e0d6c8"/>' +
          '<circle cx="-2.2" cy=".4" r=".9" fill="#333"/><circle cx="2.2" cy="-.6" r=".9" fill="#333"/><path d="M-2 2.6 Q0 4.4 2 2.6" stroke="#333" stroke-width=".8" fill="none" stroke-linecap="round"/>' +
          '<circle cx="-4" cy="2.4" r="1" fill="#ffb3c7" opacity=".8"/><circle cx="4" cy="1.6" r="1" fill="#ffb3c7" opacity=".8"/>';
        const path = 'M58 8 A60 26 0 1 1 57.9 8';
        return animOn()
          ? `<g><animateMotion dur="5s" repeatCount="indefinite" path="${path}"/>${moon}</g>`
          : `<g transform="translate(112 12)">${moon}</g>`;
      }
      case 'flameAura':
        return `<g class="flame-aura">${[[8, 14, -30], [30, 6, -10], [60, 4, 0], [90, 8, 12], [112, 22, 40], [112, 46, 140], [90, 60, 170], [60, 64, 180], [30, 62, 190], [8, 54, 210]]
          .map(([x, y, r], i) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 0 Q-4 -6 0 -13 Q4 -6 0 0 Z" fill="${i % 2 ? '#ffd23f' : '#ff6d00'}" opacity=".9" class="flicker" style="animation-delay:${i * -0.13}s"/></g>`).join('')}</g>`;
      case 'orbitRings':
        return `<g class="orbit"><ellipse cx="58" cy="34" rx="62" ry="11" transform="rotate(-10 58 34)" fill="none" stroke="#ffd23f" stroke-width="2.5" opacity=".85"/>` +
               `<ellipse cx="58" cy="34" rx="54" ry="8" transform="rotate(-10 58 34)" fill="none" stroke="#7afcff" stroke-width="1.5" opacity=".7"/>` +
               `<circle cx="2" cy="44" r="4" fill="#ff70a6"/><circle cx="116" cy="22" r="3.2" fill="#7afcff"/><circle cx="96" cy="47" r="2.4" fill="#fff59d"/></g>`;
      case 'rainbowAura':
        return [[0, 8, 5, '#ff4d4d'], [112, 4, 5.5, '#ffd23f'], [118, 58, 4.5, '#7ed957'], [28, 66, 4, '#3fa9ff'], [86, 66, 5, '#9b5de5'], [50, 0, 3.5, '#ff70a6'], [-6, 52, 4, '#00e5ff'], [100, 30, 2.5, '#ffffff']]
          .map(([x, y, r, c], i) => `<path d="${starPath(x, y, r)}" fill="${c}" class="twinkle" style="animation-delay:${i * -0.25}s"/>`).join('') +
          `<ellipse cx="58" cy="34" rx="64" ry="34" fill="none" stroke="url(#rainbowGlow)" stroke-width="3" opacity=".45" class="halo"/>`;
      case 'aura':
        return [[2, 8, 4], [110, 6, 5], [116, 60, 4], [30, 66, 3.5], [84, 64, 4.5], [52, 2, 3], [-4, 54, 3]]
          .map(([x, y, r], i) => `<path d="${starPath(x, y, r)}" fill="${i % 2 ? '#fff59d' : '#ffffff'}" class="twinkle" style="animation-delay:${i * -0.3}s"/>`).join('');
      default: return '';
    }
  }

  /** A wave path from x0 to x1 (for ribbons and beams). */
  function wave(x0, x1, y, amp, period, phase) {
    let d = '';
    for (let x = x0; x <= x1; x += 2) {
      const yy = y + amp * Math.sin(((x / period) * 2 + (phase || 0)) * Math.PI);
      d += (x === x0 ? 'M' : 'L') + x + ' ' + yy.toFixed(2) + ' ';
    }
    return d;
  }

  /** Drawn trails (not emoji). Moving parts scroll to the left, away from the rocket. */
  function trailArt(id) {
    switch (id) {
      case 'warp': {
        const lines = [[4, 0, 26], [9, 18, 34], [14, 6, 22], [19, 30, 30], [24, 12, 24], [7, 44, 18], [17, 50, 26], [26, 38, 16], [12, 26, 14], [22, 2, 12]];
        const set = (dx) => lines.map(([y, x, l], i) => `<rect x="${x + dx}" y="${y}" width="${l}" height="${i % 3 ? 0.9 : 1.6}" rx=".8" fill="${i % 2 ? '#bde8ff' : '#ffffff'}"/>`).join('');
        return `<g class="scroll scroll-fast">${set(60)}${set(120)}${set(180)}</g>`;
      }
      case 'ribbon':
        return `<g class="scroll scroll-mid"><path d="${wave(0, 220, 11, 6, 40, 0)}" stroke="#ff70a6" stroke-width="4" fill="none" stroke-linecap="round"/>` +
          `<path d="${wave(0, 220, 19, 6, 40, 1)}" stroke="#b388ff" stroke-width="4" fill="none" stroke-linecap="round"/>` +
          `<path d="${wave(0, 220, 11, 6, 40, 0)}" stroke="#fff" stroke-width="1" fill="none" opacity=".7"/></g>`;
      case 'neonWave':
        return `<g class="scroll scroll-mid neon"><path d="${wave(0, 220, 15, 8, 30, 0)}" stroke="#00e5ff" stroke-width="4" fill="none" stroke-linecap="round"/>` +
          `<path d="${wave(0, 220, 15, 8, 30, 0)}" stroke="#e0ffff" stroke-width="1.4" fill="none"/>` +
          `<path d="${wave(0, 220, 15, 5, 30, 0.5)}" stroke="#ff00e6" stroke-width="2" fill="none" opacity=".8"/></g>`;
      case 'helix': {
        let rungs = '';
        for (let x = 0; x <= 220; x += 5) {
          const a = 15 + 9 * Math.sin((x / 40) * 2 * Math.PI), b = 15 - 9 * Math.sin((x / 40) * 2 * Math.PI);
          rungs += `<line x1="${x}" y1="${a.toFixed(1)}" x2="${x}" y2="${b.toFixed(1)}" stroke="${x % 10 ? '#7ed957' : '#ffd23f'}" stroke-width="1.2" opacity=".75"/>`;
        }
        return `<g class="scroll scroll-slow">${rungs}<path d="${wave(0, 220, 15, 9, 40, 0)}" stroke="#3fa9ff" stroke-width="2.6" fill="none"/>` +
          `<path d="${wave(0, 220, 15, 9, 40, 1)}" stroke="#ff4d8d" stroke-width="2.6" fill="none"/></g>`;
      }
      case 'electric': {
        const bolts = ['M120 15 L104 9 L94 18 L80 8 L68 19 L54 11 L42 20 L28 12 L14 17 L0 13',
          'M120 15 L106 20 L92 11 L82 21 L70 10 L56 19 L44 9 L30 18 L16 11 L0 16',
          'M120 15 L102 13 L96 22 L84 12 L72 17 L60 7 L46 16 L34 10 L20 20 L0 14'];
        return bolts.map((d, i) => `<g class="zap" style="animation-delay:${i * -0.1}s"><path d="${d}" stroke="#7c4dff" stroke-width="4" fill="none" opacity=".6"/>` +
          `<path d="${d}" stroke="#e8f7ff" stroke-width="1.5" fill="none"/></g>`).join('');
      }
      case 'shootingStars':
        return [[8, 0, 5], [21, -0.45, 4], [14, -0.9, 3.5], [25, -1.15, 3], [5, -0.7, 3]].map(([y, delay, r], i) =>
          `<g class="shoot" style="animation-delay:${delay}s"><path d="M${118 + r} ${y - r * 0.5} L${160} ${y} L${118 + r} ${y + r * 0.5} Z" fill="${i % 2 ? '#fff59d' : '#b3e5fc'}" opacity=".85"/>` +
          `<path d="${starPath(118, y, r)}" fill="${i % 2 ? '#ffd23f' : '#ffffff'}" stroke="${i % 2 ? '#ff9f1c' : '#8ff0ff'}" stroke-width=".6"/></g>`).join('');
      case 'phoenix':
        return `<g class="phoenix">` +
          [[0, '#ff3d00', 13], [8, '#ff9100', 10], [16, '#ffd23f', 7]].map(([dx, c, h]) =>
            `<path d="M120 15 Q100 ${15 - h} 80 ${15 - h * 0.6} Q60 ${15 - h * 1.1} 40 ${15 - h * 0.4} Q24 ${15 - h * 0.9} ${4 + dx} 15 Q24 ${15 + h * 0.9} 40 ${15 + h * 0.4} Q60 ${15 + h * 1.1} 80 ${15 + h * 0.6} Q100 ${15 + h} 120 15 Z" fill="${c}" opacity=".85"/>`).join('') +
          `</g><g class="scroll scroll-mid">${[[70, 6], [100, 24], [130, 10], [160, 22], [190, 4], [210, 18]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" fill="#fff59d"/>`).join('')}</g>`;
      case 'afterimage':
        return [0, 1, 2].map((i) => {
          const x = 84 - i * 36;
          return `<g class="echo" style="animation-delay:${i * -0.4}s" opacity="${0.85 - i * 0.25}">` +
            `<path d="M${x} 9 H${x + 22} Q${x + 34} 15 ${x + 22} 21 H${x} Q${x - 3} 15 ${x} 9 Z" fill="rgba(143,240,255,.28)" stroke="#8ff0ff" stroke-width="1.4"/>` +
            `<path d="M${x + 6} 9 L${x - 1} 2 L${x + 13} 9 Z M${x + 6} 21 L${x - 1} 28 L${x + 13} 21 Z" fill="rgba(143,240,255,.2)" stroke="#8ff0ff" stroke-width="1"/>` +
            `<circle cx="${x + 16}" cy="15" r="3" fill="none" stroke="#e0ffff" stroke-width="1"/></g>`;
        }).join('');
      default: return '';
    }
  }

  /** The driver in the window. "My Own Driver" shows the player's picture or chosen emoji. */
  function driverArt(driver, rocket, id) {
    if (driver.custom) {
      const c = rocket.custom !== undefined ? rocket.custom : (window.Store && window.Store.data && window.Store.data.customDriver);
      if (c && c.img && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(c.img)) {
        return `<clipPath id="${id}w"><circle cx="66" cy="34" r="10"/></clipPath>` +
          `<image href="${c.img}" x="56" y="24" width="20" height="20" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id}w)"/>`;
      }
      if (c && c.emoji) return emoji(String(c.emoji).replace(/[<>&"']/g, '').slice(0, 12), 66, 35, 14);
    }
    return emoji(driver.emoji, 66, 35, 14);
  }

  /**
   * @param {object} rocket {colour, decoration, driver, trail}
   * @param {object} [opts] {flame: bool, trail: bool, cls: string}
   */
  function render(rocket, opts) {
    opts = opts || {};
    const C = window.Catalog;
    const col = C.get('colour', rocket.colour);
    const driver = C.get('driver', rocket.driver);
    const trailDef = C.get('trail', rocket.trail);
    const id = 'r' + (++uid);
    const paint = bodyPaint(col, id);
    const defs = `<clipPath id="${id}c"><path d="${BODY}"/></clipPath>` + paint.defs;
    const accent = col.accent;
    // Decorations stack in a fixed order so the right things sit on top of each other.
    const decos = C.decoList(rocket.decoration);
    const layerOf = (d) => C.get('decoration', d).layer;
    const rainbowDef = decos.includes('rainbowAura')
      ? '<linearGradient id="rainbowGlow" x1="0" x2="1"><stop offset="0" stop-color="#ff4d4d"/><stop offset=".25" stop-color="#ffd23f"/><stop offset=".5" stop-color="#7ed957"/><stop offset=".75" stop-color="#3fa9ff"/><stop offset="1" stop-color="#9b5de5"/></linearGradient>' : '';
    const on = (...layers) => decos.filter((d) => layers.includes(layerOf(d)));
    const each = (list, fn) => list.map((d) => fn(d, accent)).join('');
    const flame = opts.flame === false ? '' :
      `<g class="exhaust"><path d="M14 24 Q-6 34 14 44 Q6 34 14 24 Z" fill="#ff7b00"/><path d="M14 28 Q2 34 14 40 Q9 34 14 28 Z" fill="#ffe14d"/></g>`;

    const svg =
      `<svg class="rocket-svg" viewBox="-8 0 130 68" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">` +
      `<defs>${defs}${rainbowDef}</defs>` +
      flame +
      each(on('wings', 'head'), accessoryBack) +
      // fins
      `<path d="M30 20 L16 3 Q14 0 19 1 L48 20 Z" fill="${accent}" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/>` +
      `<path d="M30 48 L16 65 Q14 68 19 67 L48 48 Z" fill="${accent}" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/>` +
      `<rect x="11" y="24" width="9" height="20" rx="3" fill="#6b7280"/>` +
      // body
      `<path d="${BODY}" fill="${paint.fill}"/>` +
      `<g clip-path="url(#${id}c)">` +
        each(on('pattern'), bodyDecoration) + each(on('sticker'), bodyDecoration) +
        `<path d="M88 14 Q120 34 88 54 Z" fill="${accent}"/>` +
        each(on('face'), bodyDecoration) + each(on('mouth'), bodyDecoration) +
        `<ellipse cx="55" cy="24" rx="32" ry="4" fill="#fff" opacity=".35"/>` +
      `</g>` +
      `<path d="${BODY}" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="2"/>` +
      // window + driver
      `<circle cx="66" cy="34" r="11.5" fill="#d6f4ff" stroke="${accent}" stroke-width="3"/>` +
      driverArt(driver, rocket, id) +
      `<path d="M59 29 Q62 25 67 25" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/>` +
      each(on('boosters'), accessoryFront) + each(on('head'), accessoryFront) +
      each(on('nose'), accessoryFront) + each(on('orbit'), accessoryFront) + each(on('aura'), accessoryFront) +
      `</svg>`;

    let trail = '';
    if (opts.trail !== false && trailDef.art) {
      trail = `<div class="trail trail-art trail-${rocket.trail}"><svg viewBox="0 0 120 30" preserveAspectRatio="none" aria-hidden="true">${trailArt(rocket.trail)}</svg></div>`;
    } else if (opts.trail !== false) {
      const em = trailDef.emoji;
      const style = em ? ` style="--e1:'${em[0]}';--e2:'${em[1] || em[0]}'"` : '';
      trail = `<div class="trail trail-${rocket.trail}${em ? ' trail-emoji' : ''}"${style}><i></i><i></i><i></i><i></i></div>`;
    }
    const glow = col.glow ? ` has-glow" style="--glow:${col.glow}` : '';
    return `<div class="rocket ${opts.cls || ''}${glow}">${trail}${svg}</div>`;
  }

  window.RocketArt = { render };
})();
