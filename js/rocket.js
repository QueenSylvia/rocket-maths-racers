/* Draws a cartoon rocket (pointing right) as inline SVG from a customisation object. */
(function () {
  'use strict';

  let uid = 0;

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
      case 'checker': {
        let s = '';
        for (let c = 0; c < 4; c++) for (let r = 0; r < 8; r++) {
          if ((c + r) % 2 === 0) s += `<rect x="${22 + c * 4}" y="${16 + r * 4.5}" width="4" height="4.5" fill="#111"/>`;
          else s += `<rect x="${22 + c * 4}" y="${16 + r * 4.5}" width="4" height="4.5" fill="#fff"/>`;
        }
        return s;
      }
      case 'heart': return emoji('💖', 40, 32, 13);
      case 'smiley': return emoji('😊', 40, 32, 13);
      case 'planet': return emoji('🪐', 40, 32, 14);
      case 'medal': return emoji('🏅', 40, 33, 13);
      default: return '';
    }
  }

  // Accessories drawn outside the body
  function accessoryBack(id) {
    if (id === 'wings') {
      return `<path d="M40 30 L58 30 L44 4 Q40 0 37 6 Z" fill="#e8f4ff" stroke="#9ec9f5" stroke-width="1.5"/>` +
             `<path d="M40 38 L58 38 L44 62 Q40 66 37 60 Z" fill="#e8f4ff" stroke="#9ec9f5" stroke-width="1.5"/>`;
    }
    return '';
  }
  function accessoryFront(id) {
    if (id === 'antenna') {
      return `<line x1="74" y1="20" x2="80" y2="5" stroke="#555" stroke-width="2" stroke-linecap="round"/><circle cx="80" cy="5" r="3.5" fill="#ff3b6b" class="blink"/>`;
    }
    if (id === 'crown') return emoji('👑', 66, 13, 13);
    return '';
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
    const id = 'r' + (++uid);
    let bodyFill = col.body;
    let defs = `<clipPath id="${id}c"><path d="M18 18 H88 Q118 34 88 50 H18 Q12 34 18 18 Z"/></clipPath>`;
    if (col.gradient) {
      const stops = col.gradient.map((c, i) => `<stop offset="${(i / (col.gradient.length - 1)) * 100}%" stop-color="${c}"/>`).join('');
      defs += `<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1">${stops}</linearGradient>`;
      bodyFill = `url(#${id}g)`;
    }
    const accent = col.accent;
    const flame = opts.flame === false ? '' :
      `<g class="exhaust"><path d="M14 24 Q-6 34 14 44 Q6 34 14 24 Z" fill="#ff7b00"/><path d="M14 28 Q2 34 14 40 Q9 34 14 28 Z" fill="#ffe14d"/></g>`;

    const svg =
      `<svg class="rocket-svg" viewBox="-8 0 130 68" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">` +
      `<defs>${defs}</defs>` +
      flame +
      accessoryBack(rocket.decoration) +
      // fins
      `<path d="M30 20 L16 3 Q14 0 19 1 L48 20 Z" fill="${accent}" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/>` +
      `<path d="M30 48 L16 65 Q14 68 19 67 L48 48 Z" fill="${accent}" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/>` +
      `<rect x="11" y="24" width="9" height="20" rx="3" fill="#6b7280"/>` +
      // body
      `<path d="M18 18 H88 Q118 34 88 50 H18 Q12 34 18 18 Z" fill="${bodyFill}"/>` +
      `<g clip-path="url(#${id}c)">` +
        bodyDecoration(rocket.decoration, accent) +
        `<path d="M88 14 Q120 34 88 54 Z" fill="${accent}"/>` +
        `<ellipse cx="55" cy="24" rx="32" ry="4" fill="#fff" opacity=".35"/>` +
      `</g>` +
      `<path d="M18 18 H88 Q118 34 88 50 H18 Q12 34 18 18 Z" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="2"/>` +
      // window + driver
      `<circle cx="66" cy="34" r="11.5" fill="#d6f4ff" stroke="${accent}" stroke-width="3"/>` +
      emoji(driver.emoji, 66, 35, 14) +
      `<path d="M59 29 Q62 25 67 25" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/>` +
      accessoryFront(rocket.decoration) +
      `</svg>`;

    const trail = opts.trail === false ? '' : `<div class="trail trail-${rocket.trail}"><i></i><i></i><i></i><i></i></div>`;
    return `<div class="rocket ${opts.cls || ''}">${trail}${svg}</div>`;
  }

  window.RocketArt = { render };
})();
