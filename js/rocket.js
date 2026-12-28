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
        each(on('face'), bodyDecoration) +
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
    if (opts.trail !== false) {
      const em = trailDef.emoji;
      const style = em ? ` style="--e1:'${em[0]}';--e2:'${em[1] || em[0]}'"` : '';
      trail = `<div class="trail trail-${rocket.trail}${em ? ' trail-emoji' : ''}"${style}><i></i><i></i><i></i><i></i></div>`;
    }
    const glow = col.glow ? ` has-glow" style="--glow:${col.glow}` : '';
    return `<div class="rocket ${opts.cls || ''}${glow}">${trail}${svg}</div>`;
  }

  window.RocketArt = { render };
})();
