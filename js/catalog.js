/* Rocket parts, unlock costs, streak rewards and opponent names. */
(function () {
  'use strict';

  // cost: points needed to unlock. streak: days of longest streak needed instead.
  // Rarity tiers come from the cost (see tierOf below): Common, Rare, Epic, Legendary.
  // Colour styles: body (solid), gradient (smooth blend), split (two-tone), bands (stripes),
  // anim (colours slowly swirl), glow (glowing outline).
  const colours = [
    // Common
    { id: 'red', name: 'Rocket Red', body: '#ff4d4d', accent: '#ffd23f', cost: 0 },
    { id: 'blue', name: 'Sky Blue', body: '#3fa9ff', accent: '#ffffff', cost: 0 },
    { id: 'lime', name: 'Lime Zoom', body: '#7ed957', accent: '#1f7a3a', cost: 0 },
    { id: 'yellow', name: 'Sunny Yellow', body: '#ffd23f', accent: '#ff7b00', cost: 100 },
    { id: 'purple', name: 'Purple Pop', body: '#9b5de5', accent: '#f15bb5', cost: 150 },
    { id: 'orange', name: 'Orange Blast', body: '#ff8c42', accent: '#3d348b', cost: 150 },
    { id: 'pink', name: 'Bubblegum', body: '#ff70a6', accent: '#ffe66d', cost: 200 },
    { id: 'teal', name: 'Teal Wave', body: '#00c2a8', accent: '#ffef5e', cost: 200 },
    // Rare — mixed colours
    { id: 'mint', name: 'Mint Choc Chip', body: '#98f5e1', accent: '#6b4226', cost: 250 },
    { id: 'sunsetSplit', name: 'Sunset Split', split: ['#ff9f1c', '#ff3d77'], accent: '#fff3b0', cost: 300 },
    { id: 'oceanSplit', name: 'Sea & Sky', split: ['#7fd8ff', '#0077d9'], accent: '#ffffff', cost: 300 },
    { id: 'watermelon', name: 'Watermelon', split: ['#ff5d73', '#3cc46a'], accent: '#1a1a1a', cost: 350 },
    { id: 'bumblebee', name: 'Bumblebee', bands: ['#ffd23f', '#2b2b2b'], accent: '#ffffff', cost: 350 },
    { id: 'candyCane', name: 'Candy Cane', bands: ['#ffffff', '#ff3b5c'], accent: '#3cc46a', cost: 400 },
    { id: 'fireice', name: 'Fire & Ice', gradient: ['#ff5e3a', '#ff9a3a', '#3fa9ff'], accent: '#ffffff', cost: 400 },
    { id: 'candy', name: 'Candy Cloud', gradient: ['#ff9a9e', '#fecfef', '#a1c4fd'], accent: '#ff4d8d', cost: 450 },
    { id: 'tiger', name: 'Tiger Stripes', bands: ['#ff8c00', '#ff8c00', '#1a1a1a'], accent: '#ffffff', cost: 500 },
    { id: 'zebra', name: 'Zebra', bands: ['#ffffff', '#1a1a1a'], accent: '#ff3b6b', cost: 500 },
    { id: 'grape', name: 'Grape Soda', split: ['#c77dff', '#5a189a'], accent: '#80ffdb', cost: 550 },
    // Epic — cool blends
    { id: 'galaxy', name: 'Galaxy', gradient: ['#2b1055', '#7597de', '#d16ba5'], accent: '#ffd23f', cost: 700 },
    { id: 'lava', name: 'Lava Flow', gradient: ['#ff1e1e', '#ff8c00'], accent: '#2d2d2d', cost: 700, glow: '#ff5e00' },
    { id: 'ocean', name: 'Deep Ocean', gradient: ['#00c6fb', '#005bea'], accent: '#a8ff78', cost: 750 },
    { id: 'mermaid', name: 'Mermaid Scales', bands: ['#00f5d4', '#7b2ff7', '#f15bb5'], accent: '#fff3b0', cost: 900 },
    { id: 'slime', name: 'Toxic Slime', gradient: ['#d4ff00', '#00ff87', '#00b36b'], accent: '#5a189a', cost: 1000, glow: '#b6ff00' },
    { id: 'cottonSwirl', name: 'Cotton Candy Swirl', gradient: ['#ffb3d9', '#b3e5ff', '#fff0b3', '#ffb3d9'], accent: '#ff4d8d', cost: 1100, anim: true },
    { id: 'neon', name: 'Neon Night', gradient: ['#ff00e6', '#7b2ff7', '#00e5ff'], accent: '#ffffff', cost: 1300, glow: '#ff00e6' },
    { id: 'gold', name: 'Golden Star', gradient: ['#fff1a8', '#f9d423', '#e6a100'], accent: '#ffffff', cost: 1500, glow: '#ffd23f' },
    // Legendary — big goals!
    { id: 'rainbow', name: 'Rainbow Swirl', gradient: ['#ff4d4d', '#ffd23f', '#7ed957', '#3fa9ff', '#9b5de5', '#ff4d4d'], accent: '#ffffff', cost: 2000, anim: true },
    { id: 'holo', name: 'Holographic', gradient: ['#ff9ff3', '#a0e9ff', '#c5ffb8', '#fff5a5', '#ffb3e6', '#ff9ff3'], accent: '#ffffff', cost: 2500, anim: true, glow: '#e0f7ff' },
    { id: 'blackHole', name: 'Black Hole', gradient: ['#000000', '#3a0ca3', '#7b2ff7', '#000000'], accent: '#b388ff', cost: 3000, anim: true, glow: '#7b2ff7' },
    { id: 'dragonScale', name: 'Dragon Scale', bands: ['#1b5e20', '#43a047', '#76ff03'], accent: '#ffd23f', cost: 3500, glow: '#76ff03' },
    { id: 'diamond', name: 'Diamond', gradient: ['#ffffff', '#b9f2ff', '#e0ffff', '#a0d8ff', '#ffffff'], accent: '#7fd8ff', cost: 4000, anim: true, glow: '#b9f2ff' },
    { id: 'supernova', name: 'Supernova', gradient: ['#fff7ae', '#ff9f1c', '#ff2e63', '#7b2ff7', '#fff7ae'], accent: '#fff7ae', cost: 5000, anim: true, glow: '#ff9f1c' },
    // Streak rewards
    { id: 'comet', name: 'Comet Silver', gradient: ['#ffffff', '#c9d6ff', '#8e9eab'], accent: '#5ee7ff', streak: 3 },
    { id: 'nebula', name: 'Nebula', gradient: ['#7f00ff', '#e100ff', '#00f5d4', '#7f00ff'], accent: '#00f5d4', streak: 14, anim: true },
    { id: 'legend', name: 'Cosmic Legend', gradient: ['#000428', '#ffd700', '#ff00cc', '#000428'], accent: '#ffd700', streak: 30, anim: true, glow: '#ffd700' }
  ];

  const decorations = [
    { id: 'none', name: 'Plain', icon: '◻️', cost: 0 },
    { id: 'stripes', name: 'Racing Stripes', icon: '🏁', cost: 0 },
    { id: 'stars', name: 'Stars', icon: '⭐', cost: 100 },
    { id: 'dots', name: 'Polka Dots', icon: '🔴', cost: 100 },
    { id: 'flames', name: 'Flames', icon: '🔥', cost: 150 },
    { id: 'heart', name: 'Heart Sticker', icon: '💖', cost: 150 },
    { id: 'smiley', name: 'Smiley Sticker', icon: '😊', cost: 150 },
    { id: 'lightning', name: 'Lightning Bolt', icon: '⚡', cost: 200 },
    { id: 'planet', name: 'Planet Sticker', icon: '🪐', cost: 200 },
    { id: 'music', name: 'Music Notes', icon: '🎵', cost: 200 },
    { id: 'flower', name: 'Flower Power', icon: '🌸', cost: 200 },
    { id: 'antenna', name: 'Space Antenna', icon: '📡', cost: 250 },
    { id: 'eyes', name: 'Googly Eyes', icon: '👀', cost: 250 },
    { id: 'zigzag', name: 'Zigzag', icon: '〰️', cost: 300 },
    { id: 'checker', name: 'Chequered', icon: '🏎️', cost: 300 },
    { id: 'catEars', name: 'Cat Ears', icon: '🐱', cost: 350 },
    { id: 'bunnyEars', name: 'Bunny Ears', icon: '🐰', cost: 350 },
    { id: 'wings', name: 'Super Wings', icon: '🪽', cost: 400 },
    { id: 'gem', name: 'Sparkly Gem', icon: '💎', cost: 500 },
    { id: 'unicornHorn', name: 'Unicorn Horn', icon: '🦄', cost: 600 },
    { id: 'propeller', name: 'Propeller Hat', icon: '🚁', cost: 700 },
    { id: 'halo', name: 'Glowing Halo', icon: '😇', cost: 800 },
    { id: 'topHat', name: 'Fancy Top Hat', icon: '🎩', cost: 900 },
    { id: 'boosters', name: 'Turbo Boosters', icon: '🚀', cost: 1200 },
    { id: 'dragonWings', name: 'Dragon Wings', icon: '🐉', cost: 2000 },
    { id: 'aura', name: 'Sparkle Aura', icon: '✨', cost: 3000 },
    { id: 'medal', name: 'Gold Medal', icon: '🏅', streak: 7 },
    { id: 'crown', name: 'Royal Crown', icon: '👑', streak: 30 }
  ];

  const drivers = [
    { id: 'astronaut', name: 'Astronaut', emoji: '🧑‍🚀', cost: 0 },
    { id: 'alien', name: 'Friendly Alien', emoji: '👽', cost: 0 },
    { id: 'robot', name: 'Robo Pilot', emoji: '🤖', cost: 100 },
    { id: 'cat', name: 'Space Cat', emoji: '🐱', cost: 150 },
    { id: 'dog', name: 'Space Dog', emoji: '🐶', cost: 150 },
    { id: 'bunny', name: 'Bunny', emoji: '🐰', cost: 200 },
    { id: 'hamster', name: 'Hamster', emoji: '🐹', cost: 200 },
    { id: 'octopus', name: 'Octo Captain', emoji: '🐙', cost: 200 },
    { id: 'frog', name: 'Frog Flyer', emoji: '🐸', cost: 200 },
    { id: 'monkey', name: 'Moon Monkey', emoji: '🐵', cost: 250 },
    { id: 'tiger', name: 'Tiger', emoji: '🐯', cost: 250 },
    { id: 'koala', name: 'Koala', emoji: '🐨', cost: 250 },
    { id: 'panda', name: 'Panda Pilot', emoji: '🐼', cost: 300 },
    { id: 'fox', name: 'Fox Flyer', emoji: '🦊', cost: 300 },
    { id: 'penguin', name: 'Penguin', emoji: '🐧', cost: 300 },
    { id: 'ladybird', name: 'Ladybird', emoji: '🐞', cost: 300 },
    { id: 'lion', name: 'Lion', emoji: '🦁', cost: 350 },
    { id: 'owl', name: 'Wise Owl', emoji: '🦉', cost: 350 },
    { id: 'polarBear', name: 'Polar Bear', emoji: '🐻‍❄️', cost: 400 },
    { id: 'butterfly', name: 'Butterfly', emoji: '🦋', cost: 400 },
    { id: 'ghost', name: 'Friendly Ghost', emoji: '👻', cost: 400 },
    { id: 'shark', name: 'Shark', emoji: '🦈', cost: 450 },
    { id: 'whale', name: 'Whale', emoji: '🐳', cost: 450 },
    { id: 'unicorn', name: 'Unicorn', emoji: '🦄', cost: 500 },
    { id: 'dino', name: 'Dino', emoji: '🦖', cost: 600 },
    { id: 'wizard', name: 'Star Wizard', emoji: '🧙', cost: 700 },
    { id: 'fairy', name: 'Fairy', emoji: '🧚', cost: 900 },
    { id: 'ninja', name: 'Ninja', emoji: '🥷', cost: 1200 },
    { id: 'hero', name: 'Superhero', emoji: '🦸', cost: 1500 },
    { id: 'mermaid', name: 'Mermaid', emoji: '🧜‍♀️', cost: 2000 },
    { id: 'genie', name: 'Genie', emoji: '🧞', cost: 2500 },
    { id: 'invader', name: 'Pixel Alien', emoji: '👾', cost: 3500 },
    { id: 'dragon', name: 'Star Dragon', emoji: '🐲', streak: 14 }
  ];

  // emoji: particles drawn as emoji. Other trails are drawn with CSS (see .trail-* styles).
  const trails = [
    { id: 'smoke', name: 'Puffy Smoke', icon: '💨', cost: 0 },
    { id: 'fire', name: 'Fire Trail', icon: '🔥', cost: 150 },
    { id: 'bubbles', name: 'Bubbles', icon: '🫧', cost: 250 },
    { id: 'sparkle', name: 'Sparkles', icon: '✨', cost: 250 },
    { id: 'stars', name: 'Star Trail', icon: '⭐', cost: 300, emoji: ['⭐', '🌟'] },
    { id: 'music', name: 'Music Trail', icon: '🎶', cost: 300, emoji: ['🎵', '🎶'] },
    { id: 'snow', name: 'Snowflakes', icon: '❄️', cost: 300, emoji: ['❄️', '❄️'] },
    { id: 'flowers', name: 'Flower Trail', icon: '🌸', cost: 300, emoji: ['🌸', '🌼'] },
    { id: 'lightning', name: 'Lightning', icon: '⚡', cost: 350 },
    { id: 'hearts', name: 'Hearts', icon: '💗', cost: 350, emoji: ['💗', '💖'] },
    { id: 'confetti', name: 'Confetti', icon: '🎊', cost: 400 },
    { id: 'plasma', name: 'Plasma Beam', icon: '🔷', cost: 400 },
    { id: 'candy', name: 'Candy Stripe', icon: '🍬', cost: 450 },
    { id: 'rainbow', name: 'Rainbow', icon: '🌈', cost: 500 },
    { id: 'lava', name: 'Lava Drip', icon: '🌋', cost: 600 },
    { id: 'pixel', name: 'Pixel Blocks', icon: '🟪', cost: 700 },
    { id: 'galaxy', name: 'Galaxy Dust', icon: '🌌', cost: 900 },
    { id: 'aurora', name: 'Aurora Lights', icon: '🌠', cost: 1500 },
    { id: 'dragonFire', name: 'Dragon Fire', icon: '🐉', cost: 2500, emoji: ['🔥', '🔥'] },
    { id: 'supernova', name: 'Supernova Blast', icon: '💥', cost: 4000, emoji: ['✨', '💫'] },
    { id: 'cometTail', name: 'Comet Tail', icon: '☄️', streak: 7 }
  ];

  const TIERS = [
    { id: 'common', name: 'Common', max: 200 },
    { id: 'rare', name: 'Rare', max: 600 },
    { id: 'epic', name: 'Epic', max: 1500 },
    { id: 'legendary', name: 'Legendary', max: Infinity }
  ];
  function tierOf(item) {
    if (item.streak) return { id: 'streak', name: 'Streak reward' };
    return TIERS.find((t) => item.cost <= t.max);
  }

  const milestones = [
    { days: 3, bonus: 50, rewards: [['colour', 'comet']], title: '3-day streak' },
    { days: 7, bonus: 100, rewards: [['decoration', 'medal'], ['trail', 'cometTail']], title: '7-day streak' },
    { days: 14, bonus: 200, rewards: [['driver', 'dragon'], ['colour', 'nebula']], title: '14-day streak' },
    { days: 30, bonus: 500, rewards: [['colour', 'legend'], ['decoration', 'crown']], title: '30-day streak' }
  ];

  const firstNames = ['Zara', 'Max', 'Nova', 'Raj', 'Luna', 'Bo', 'Sami', 'Ollie', 'Pip', 'Kai', 'Mia', 'Gus',
    'Tia', 'Quinn', 'Jada', 'Sam', 'Zoe', 'Leo', 'Ava', 'Finn', 'Isla', 'Theo', 'Ruby', 'Omar', 'Priya',
    'Hugo', 'Ivy', 'Noah', 'Aria', 'Eli', 'Maya', 'Arlo', 'Freya', 'Kofi', 'Mei', 'Ezra', 'Lola', 'Yusuf'];
  const titles = ['Captain', 'Zippy', 'Astro', 'Rocket', 'Blaze', 'Star', 'Orbit', 'Cosmo', 'Meteor', 'Galaxy',
    'Twinkle', 'Jet', 'Turbo', 'Comet', 'Nebula', 'Sparky', 'Lunar', 'Solar', 'Zoom', 'Pilot'];

  function byId(list, id) { return list.find((x) => x.id === id) || list[0]; }

  window.Catalog = {
    colours, decorations, drivers, trails, milestones, firstNames, titles, tierOf,
    slots: { colour: colours, decoration: decorations, driver: drivers, trail: trails },
    slotNames: { colour: 'Colour', decoration: 'Decoration', driver: 'Driver', trail: 'Trail' },
    get(slot, id) { return byId(this.slots[slot], id); },
    randomRocket() {
      const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
      return {
        colour: pick(colours).id,
        decoration: pick(decorations).id,
        driver: pick(drivers).id,
        trail: pick(trails).id
      };
    },
    randomNames(count, exclude) {
      const used = new Set([exclude]);
      const out = [];
      while (out.length < count) {
        const n = (Math.random() < 0.55 ? titles[Math.floor(Math.random() * titles.length)] + ' ' : '') +
          firstNames[Math.floor(Math.random() * firstNames.length)];
        const first = n.split(' ').pop();
        if (![...used].some((u) => u && u.split(' ').pop() === first)) { used.add(n); out.push(n); }
      }
      return out;
    }
  };
})();
