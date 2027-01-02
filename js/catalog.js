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
    { id: 'yellow', name: 'Sunny Yellow', body: '#ffd23f', accent: '#ff7b00', cost: 200 },
    { id: 'purple', name: 'Purple Pop', body: '#9b5de5', accent: '#f15bb5', cost: 300 },
    { id: 'orange', name: 'Orange Blast', body: '#ff8c42', accent: '#3d348b', cost: 300 },
    { id: 'pink', name: 'Bubblegum', body: '#ff70a6', accent: '#ffe66d', cost: 400 },
    { id: 'teal', name: 'Teal Wave', body: '#00c2a8', accent: '#ffef5e', cost: 400 },
    // Plain basic colours — one colour all over
    { id: 'plainRed', name: 'Plain Red', body: '#f03e3e', accent: '#c92a2a', cost: 150 },
    { id: 'plainOrange', name: 'Plain Orange', body: '#fd7e14', accent: '#d9480f', cost: 150 },
    { id: 'plainYellow', name: 'Plain Yellow', body: '#fcc419', accent: '#e8a200', cost: 150 },
    { id: 'plainGreen', name: 'Plain Green', body: '#37b24d', accent: '#2b8a3e', cost: 150 },
    { id: 'plainBlue', name: 'Plain Blue', body: '#1c7ed6', accent: '#1864ab', cost: 150 },
    { id: 'plainPurple', name: 'Plain Purple', body: '#7950f2', accent: '#5f3dc4', cost: 150 },
    { id: 'plainPink', name: 'Plain Pink', body: '#f06595', accent: '#c2255c', cost: 150 },
    { id: 'plainBrown', name: 'Plain Brown', body: '#a0703c', accent: '#7a5230', cost: 150 },
    { id: 'plainWhite', name: 'Plain White', body: '#f8f9fa', accent: '#ced4da', cost: 150 },
    { id: 'plainBlack', name: 'Plain Black', body: '#2b2b33', accent: '#111116', cost: 150 },
    { id: 'plainGrey', name: 'Plain Grey', body: '#adb5bd', accent: '#868e96', cost: 150 },
    // Rare — mixed colours
    { id: 'mint', name: 'Mint Choc Chip', body: '#98f5e1', accent: '#6b4226', cost: 750 },
    { id: 'sunsetSplit', name: 'Sunset Split', split: ['#ff9f1c', '#ff3d77'], accent: '#fff3b0', cost: 900 },
    { id: 'oceanSplit', name: 'Sea & Sky', split: ['#7fd8ff', '#0077d9'], accent: '#ffffff', cost: 900 },
    { id: 'watermelon', name: 'Watermelon', split: ['#ff5d73', '#3cc46a'], accent: '#1a1a1a', cost: 1100 },
    { id: 'bumblebee', name: 'Bumblebee', bands: ['#ffd23f', '#2b2b2b'], accent: '#ffffff', cost: 1100 },
    { id: 'candyCane', name: 'Candy Cane', bands: ['#ffffff', '#ff3b5c'], accent: '#3cc46a', cost: 1300 },
    { id: 'fireice', name: 'Fire & Ice', gradient: ['#ff5e3a', '#ff9a3a', '#3fa9ff'], accent: '#ffffff', cost: 1300 },
    { id: 'candy', name: 'Candy Cloud', gradient: ['#ff9a9e', '#fecfef', '#a1c4fd'], accent: '#ff4d8d', cost: 1500 },
    { id: 'tiger', name: 'Tiger Stripes', bands: ['#ff8c00', '#ff8c00', '#1a1a1a'], accent: '#ffffff', cost: 1700 },
    { id: 'zebra', name: 'Zebra', bands: ['#ffffff', '#1a1a1a'], accent: '#ff3b6b', cost: 1700 },
    { id: 'grape', name: 'Grape Soda', split: ['#c77dff', '#5a189a'], accent: '#80ffdb', cost: 1850 },
    // Epic — cool blends
    { id: 'galaxy', name: 'Galaxy', gradient: ['#2b1055', '#7597de', '#d16ba5'], accent: '#ffd23f', cost: 2500 },
    { id: 'lava', name: 'Lava Flow', gradient: ['#ff1e1e', '#ff8c00'], accent: '#2d2d2d', cost: 2500, glow: '#ff5e00' },
    { id: 'ocean', name: 'Deep Ocean', gradient: ['#00c6fb', '#005bea'], accent: '#a8ff78', cost: 2800 },
    { id: 'mermaid', name: 'Mermaid Scales', bands: ['#00f5d4', '#7b2ff7', '#f15bb5'], accent: '#fff3b0', cost: 3500 },
    { id: 'slime', name: 'Toxic Slime', gradient: ['#d4ff00', '#00ff87', '#00b36b'], accent: '#5a189a', cost: 4000, glow: '#b6ff00' },
    { id: 'cottonSwirl', name: 'Cotton Candy Swirl', gradient: ['#ffb3d9', '#b3e5ff', '#fff0b3', '#ffb3d9'], accent: '#ff4d8d', cost: 4500, anim: true },
    { id: 'neon', name: 'Neon Night', gradient: ['#ff00e6', '#7b2ff7', '#00e5ff'], accent: '#ffffff', cost: 5500, glow: '#ff00e6' },
    { id: 'gold', name: 'Golden Star', gradient: ['#fff1a8', '#f9d423', '#e6a100'], accent: '#ffffff', cost: 6000, glow: '#ffd23f' },
    // Legendary — big goals!
    { id: 'rainbow', name: 'Rainbow Swirl', gradient: ['#ff4d4d', '#ffd23f', '#7ed957', '#3fa9ff', '#9b5de5', '#ff4d4d'], accent: '#ffffff', cost: 8000, anim: true },
    { id: 'holo', name: 'Holographic', gradient: ['#ff9ff3', '#a0e9ff', '#c5ffb8', '#fff5a5', '#ffb3e6', '#ff9ff3'], accent: '#ffffff', cost: 10000, anim: true, glow: '#e0f7ff' },
    { id: 'blackHole', name: 'Black Hole', gradient: ['#000000', '#3a0ca3', '#7b2ff7', '#000000'], accent: '#b388ff', cost: 12500, anim: true, glow: '#7b2ff7' },
    { id: 'dragonScale', name: 'Dragon Scale', bands: ['#1b5e20', '#43a047', '#76ff03'], accent: '#ffd23f', cost: 15000, glow: '#76ff03' },
    { id: 'diamond', name: 'Diamond', gradient: ['#ffffff', '#b9f2ff', '#e0ffff', '#a0d8ff', '#ffffff'], accent: '#7fd8ff', cost: 20000, anim: true, glow: '#b9f2ff' },
    { id: 'supernova', name: 'Supernova', gradient: ['#fff7ae', '#ff9f1c', '#ff2e63', '#7b2ff7', '#fff7ae'], accent: '#fff7ae', cost: 25000, anim: true, glow: '#ff9f1c' },
    // Streak rewards
    { id: 'comet', name: 'Comet Silver', gradient: ['#ffffff', '#c9d6ff', '#8e9eab'], accent: '#5ee7ff', streak: 3 },
    { id: 'nebula', name: 'Nebula', gradient: ['#7f00ff', '#e100ff', '#00f5d4', '#7f00ff'], accent: '#00f5d4', streak: 14, anim: true },
    { id: 'legend', name: 'Cosmic Legend', gradient: ['#000428', '#ffd700', '#ff00cc', '#000428'], accent: '#ffd700', streak: 30, anim: true, glow: '#ffd700' },
    { id: 'blazingStreak', name: 'Blazing Streak', gradient: ['#ff3d00', '#ff9100', '#ffea00', '#ff3d00'], accent: '#fff3c4', streak: 21, anim: true, glow: '#ff9100' },
    { id: 'eternalFlame', name: 'Eternal Flame', gradient: ['#1a0033', '#ff006e', '#ffbe0b', '#3a86ff', '#1a0033'], accent: '#ffbe0b', streak: 60, anim: true, glow: '#ff006e' },
    { id: 'streakGold', name: '90-Day Legend Gold', gradient: ['#fff8d6', '#ffd700', '#ffae00', '#fff3a8', '#ffd700'], accent: '#ffffff', streak: 90, anim: true, glow: '#ffe066' },
    // Pretty pastels
    { id: 'babyPink', name: 'Baby Pink', body: '#ffb3d1', accent: '#ff70a6', cost: 300 },
    { id: 'lavender', name: 'Lavender', body: '#c9b6ff', accent: '#7b5cd6', cost: 300 },
    { id: 'peach', name: 'Peach Fizz', body: '#ffc8a2', accent: '#ff8c69', cost: 350 },
    { id: 'strawberryMilk', name: 'Strawberry Milk', split: ['#ffe0ec', '#ff7eb0'], accent: '#ffffff', cost: 1200 },
    { id: 'lilacRibbons', name: 'Lilac Ribbons', bands: ['#f3d1ff', '#c9b6ff'], accent: '#ff70a6', cost: 1600 },
    { id: 'sakura', name: 'Cherry Blossom', gradient: ['#fff0f5', '#ffc2d9', '#ff8fb8'], accent: '#ffffff', cost: 2600 },
    { id: 'roseGold', name: 'Rose Gold', gradient: ['#f7cac9', '#e8a0a0', '#b76e79', '#f7cac9'], accent: '#fff0f3', cost: 7000, anim: true, glow: '#ffd6e0' },
    // Cosmic — bought with 💠 Cosmic Crystals from daily quests
    { id: 'prism', name: 'Prism Shift', gradient: ['#ff6ec7', '#7afcff', '#feff9c', '#b28dff', '#7afcff', '#ff6ec7'], accent: '#ffffff', crystals: 7, anim: true, glow: '#f0d9ff' },
    { id: 'starlight', name: 'Starlight', gradient: ['#0b1d51', '#3c4fe0', '#a5b4ff', '#0b1d51'], accent: '#fff59d', crystals: 5, anim: true, glow: '#c5d0ff' },
    { id: 'pastelDream', name: 'Pastel Dream', gradient: ['#ffd1dc', '#c1f0ff', '#e0c3fc', '#fff5ba', '#ffd1dc'], accent: '#ff70a6', crystals: 6, anim: true, glow: '#fff0fa' },
    { id: 'eclipse', name: 'Solar Eclipse', gradient: ['#120000', '#3d0c02', '#ff9100', '#ffe259', '#120000'], accent: '#ffb300', crystals: 6, anim: true, glow: '#ffb74d' }
  ];

  const decorations = [
    { id: 'none', name: 'Plain', icon: '◻️', cost: 0 },
    { id: 'stripes', name: 'Racing Stripes', icon: '🏁', cost: 0, layer: 'pattern' },
    { id: 'stars', name: 'Stars', icon: '⭐', cost: 200, layer: 'pattern' },
    { id: 'dots', name: 'Polka Dots', icon: '🔴', cost: 200, layer: 'pattern' },
    { id: 'flames', name: 'Flames', icon: '🔥', cost: 300, layer: 'pattern' },
    { id: 'heart', name: 'Heart Sticker', icon: '💖', cost: 300, layer: 'sticker' },
    { id: 'smiley', name: 'Smiley Sticker', icon: '😊', cost: 300, layer: 'sticker' },
    { id: 'lightning', name: 'Lightning Bolt', icon: '⚡', cost: 400, layer: 'sticker' },
    { id: 'planet', name: 'Planet Sticker', icon: '🪐', cost: 400, layer: 'sticker' },
    { id: 'music', name: 'Music Notes', icon: '🎵', cost: 400, layer: 'sticker' },
    { id: 'flower', name: 'Flower Power', icon: '🌸', cost: 400, layer: 'sticker' },
    { id: 'antenna', name: 'Space Antenna', icon: '📡', cost: 750, layer: 'head' },
    { id: 'eyes', name: 'Googly Eyes', icon: '👀', cost: 750, layer: 'face' },
    { id: 'zigzag', name: 'Zigzag', icon: '〰️', cost: 900, layer: 'pattern' },
    { id: 'checker', name: 'Chequered', icon: '🏎️', cost: 900, layer: 'pattern' },
    { id: 'catEars', name: 'Cat Ears', icon: '🐱', cost: 1100, layer: 'head' },
    { id: 'bunnyEars', name: 'Bunny Ears', icon: '🐰', cost: 1100, layer: 'head' },
    { id: 'wings', name: 'Super Wings', icon: '🪽', cost: 1300, layer: 'wings' },
    { id: 'gem', name: 'Sparkly Gem', icon: '💎', cost: 1700, layer: 'sticker' },
    { id: 'unicornHorn', name: 'Unicorn Horn', icon: '🦄', cost: 2000, layer: 'nose' },
    { id: 'propeller', name: 'Propeller Hat', icon: '🚁', cost: 2500, layer: 'head' },
    { id: 'halo', name: 'Glowing Halo', icon: '😇', cost: 3000, layer: 'head' },
    { id: 'topHat', name: 'Fancy Top Hat', icon: '🎩', cost: 3500, layer: 'head' },
    { id: 'boosters', name: 'Turbo Boosters', icon: '🚀', cost: 5000, layer: 'boosters', clash: ['head'] },
    { id: 'dragonWings', name: 'Dragon Wings', icon: '🐉', cost: 8000, layer: 'wings' },
    { id: 'aura', name: 'Sparkle Aura', icon: '✨', cost: 12500, layer: 'aura' },
    // Drawn decorations
    { id: 'racingNumber', name: 'Racing Number', icon: '1️⃣', cost: 450, layer: 'sticker' },
    { id: 'hexes', name: 'Honeycomb', icon: '🐝', cost: 800, layer: 'pattern' },
    { id: 'starBadge', name: 'Star Badge', icon: '🎖️', cost: 1200, layer: 'sticker' },
    { id: 'sharkTeeth', name: 'Shark Teeth', icon: '🦈', cost: 1500, layer: 'mouth' },
    { id: 'circuit', name: 'Circuit Board', icon: '🔌', cost: 1800, layer: 'pattern' },
    { id: 'scales', name: 'Dragon Scales', icon: '🐲', cost: 2200, layer: 'pattern' },
    { id: 'vikingHorns', name: 'Viking Helmet', icon: '⚔️', cost: 2800, layer: 'head' },
    { id: 'drill', name: 'Super Drill', icon: '🔩', cost: 6500, layer: 'nose' },
    { id: 'wizardHat', name: 'Wizard Hat', icon: '🧙', cost: 7000, layer: 'head' },
    { id: 'butterflyWings', name: 'Butterfly Wings', icon: '🦋', cost: 7000, layer: 'wings', clash: ['head'] },
    { id: 'cracks', name: 'Lava Cracks', icon: '🌋', cost: 6500, layer: 'pattern' },
    { id: 'moonBuddy', name: 'Moon Buddy', icon: '🌝', crystals: 8, layer: 'orbit' },
    { id: 'angelWings', name: 'Angel Wings', icon: '👼', cost: 9000, layer: 'wings' },
    { id: 'flameAura', name: 'Flame Aura', icon: '🔥', crystals: 10, layer: 'aura' },
    // Cute & pretty
    { id: 'strawberry', name: 'Strawberry', icon: '🍓', cost: 450, layer: 'sticker' },
    { id: 'pastelPolka', name: 'Pastel Polka', icon: '🫧', cost: 500, layer: 'pattern' },
    { id: 'heartPattern', name: 'Love Hearts', icon: '💕', cost: 600, layer: 'pattern' },
    { id: 'cupcake', name: 'Cupcake', icon: '🧁', cost: 650, layer: 'sticker' },
    { id: 'cuteSmile', name: 'Rosy Smile', icon: '☺️', cost: 700, layer: 'mouth' },
    { id: 'bow', name: 'Big Bow', icon: '🎀', cost: 900, layer: 'head' },
    { id: 'kittyWhiskers', name: 'Kitty Whiskers', icon: '🐱', cost: 1200, layer: 'mouth' },
    // Eyes (one pair at a time) and mouths (one at a time) to make a face on the nose
    { id: 'sparkleEyes', name: 'Sparkly Eyes', icon: '🥺', cost: 600, layer: 'face' },
    { id: 'sleepyEyes', name: 'Sleepy Eyes', icon: '😴', cost: 450, layer: 'face' },
    { id: 'winkEyes', name: 'Cheeky Wink', icon: '😉', cost: 500, layer: 'face' },
    { id: 'lashEyes', name: 'Pretty Lashes', icon: '👁️', cost: 900, layer: 'face' },
    { id: 'heartEyes', name: 'Heart Eyes', icon: '😍', cost: 1100, layer: 'face' },
    { id: 'starEyes', name: 'Star Eyes', icon: '🤩', cost: 1300, layer: 'face' },
    { id: 'fierceEyes', name: 'Fierce Eyes', icon: '😠', cost: 1000, layer: 'face' },
    { id: 'coolShades', name: 'Cool Shades', icon: '😎', cost: 2200, layer: 'face' },
    { id: 'bigGrin', name: 'Big Grin', icon: '😁', cost: 450, layer: 'mouth' },
    { id: 'surprised', name: 'Surprised O', icon: '😮', cost: 400, layer: 'mouth' },
    { id: 'smirk', name: 'Smirk', icon: '😏', cost: 500, layer: 'mouth' },
    { id: 'tongueOut', name: 'Cheeky Tongue', icon: '😛', cost: 700, layer: 'mouth' },
    { id: 'bunnyTeeth', name: 'Bunny Teeth', icon: '🐰', cost: 800, layer: 'mouth' },
    { id: 'kissLips', name: 'Lipstick Kiss', icon: '💋', cost: 1400, layer: 'mouth' },
    { id: 'vampireFangs', name: 'Vampire Fangs', icon: '🧛', cost: 1600, layer: 'mouth' },
    { id: 'moustache', name: 'Fancy Moustache', icon: '🥸', cost: 1800, layer: 'mouth' },
    { id: 'rainbowStripe', name: 'Pastel Rainbow Stripe', icon: '🌈', cost: 1500, layer: 'pattern' },
    { id: 'flowerCrown', name: 'Flower Crown', icon: '🌸', cost: 3500, layer: 'head' },
    { id: 'cloudPuffs', name: 'Cloud Friends', icon: '☁️', cost: 4500, layer: 'orbit' },
    { id: 'tiara', name: 'Sparkly Tiara', icon: '👑', cost: 6800, layer: 'head' },
    { id: 'fairyWings', name: 'Fairy Wings', icon: '🧚', cost: 8500, layer: 'wings', clash: ['head'] },
    { id: 'medal', name: 'Gold Medal', icon: '🏅', streak: 7, layer: 'sticker' },
    { id: 'crown', name: 'Royal Crown', icon: '👑', streak: 30, layer: 'head' },
    { id: 'trophy', name: 'Champion Trophy', icon: '🏆', streak: 45, layer: 'sticker' },
    { id: 'flameCrown', name: 'Flame Crown', icon: '🔥', streak: 75, layer: 'head' },
    { id: 'goldAura', name: 'Golden Glory Aura', icon: '🌟', streak: 90, layer: 'aura' },
    { id: 'orbitRings', name: 'Orbit Rings', icon: '🪐', crystals: 6, layer: 'orbit' },
    { id: 'heartAura', name: 'Heart Aura', icon: '💖', crystals: 7, layer: 'aura' },
    { id: 'rainbowAura', name: 'Rainbow Aura', icon: '🌈', crystals: 8, layer: 'aura' }
  ];

  const drivers = [
    { id: 'astronaut', name: 'Astronaut', emoji: '🧑‍🚀', cost: 0 },
    { id: 'alien', name: 'Friendly Alien', emoji: '👽', cost: 0 },
    { id: 'robot', name: 'Robo Pilot', emoji: '🤖', cost: 200 },
    { id: 'cat', name: 'Space Cat', emoji: '🐱', cost: 300 },
    { id: 'dog', name: 'Space Dog', emoji: '🐶', cost: 300 },
    { id: 'bunny', name: 'Bunny', emoji: '🐰', cost: 400 },
    { id: 'hamster', name: 'Hamster', emoji: '🐹', cost: 400 },
    { id: 'octopus', name: 'Octo Captain', emoji: '🐙', cost: 400 },
    { id: 'frog', name: 'Frog Flyer', emoji: '🐸', cost: 400 },
    { id: 'monkey', name: 'Moon Monkey', emoji: '🐵', cost: 750 },
    { id: 'tiger', name: 'Tiger', emoji: '🐯', cost: 750 },
    { id: 'koala', name: 'Koala', emoji: '🐨', cost: 750 },
    { id: 'panda', name: 'Panda Pilot', emoji: '🐼', cost: 900 },
    { id: 'fox', name: 'Fox Flyer', emoji: '🦊', cost: 900 },
    { id: 'penguin', name: 'Penguin', emoji: '🐧', cost: 900 },
    { id: 'ladybird', name: 'Ladybird', emoji: '🐞', cost: 900 },
    { id: 'lion', name: 'Lion', emoji: '🦁', cost: 1100 },
    { id: 'owl', name: 'Wise Owl', emoji: '🦉', cost: 1100 },
    { id: 'polarBear', name: 'Polar Bear', emoji: '🐻‍❄️', cost: 1300 },
    { id: 'butterfly', name: 'Butterfly', emoji: '🦋', cost: 1300 },
    { id: 'ghost', name: 'Friendly Ghost', emoji: '👻', cost: 1300 },
    { id: 'shark', name: 'Shark', emoji: '🦈', cost: 1500 },
    { id: 'whale', name: 'Whale', emoji: '🐳', cost: 1500 },
    { id: 'unicorn', name: 'Unicorn', emoji: '🦄', cost: 1700 },
    { id: 'dino', name: 'Dino', emoji: '🦖', cost: 2000 },
    { id: 'wizard', name: 'Star Wizard', emoji: '🧙', cost: 2500 },
    { id: 'fairy', name: 'Fairy', emoji: '🧚', cost: 3500 },
    { id: 'ninja', name: 'Ninja', emoji: '🥷', cost: 5000 },
    { id: 'hero', name: 'Superhero', emoji: '🦸', cost: 6000 },
    { id: 'mermaid', name: 'Mermaid', emoji: '🧜‍♀️', cost: 8000 },
    { id: 'genie', name: 'Genie', emoji: '🧞', cost: 10000 },
    { id: 'invader', name: 'Pixel Alien', emoji: '👾', cost: 15000 },
    { id: 'chick', name: 'Baby Chick', emoji: '🐣', cost: 500 },
    { id: 'flamingo', name: 'Flamingo', emoji: '🦩', cost: 1100 },
    { id: 'teddy', name: 'Teddy Bear', emoji: '🧸', cost: 1500 },
    { id: 'swan', name: 'Swan', emoji: '🦢', cost: 2500 },
    { id: 'princess', name: 'Princess', emoji: '👸', cost: 4000 },
    { id: 'dragon', name: 'Star Dragon', emoji: '🐲', streak: 14 },
    { id: 'eagle', name: 'Golden Eagle', emoji: '🦅', streak: 21 },
    { id: 'streakElf', name: 'Speedy Elf', emoji: '🧝', streak: 60 },
    { id: 'peacock', name: 'Peacock Pilot', emoji: '🦚', crystals: 5 },
    { id: 'custom', name: 'My Own Driver', emoji: '📸', crystals: 12, custom: true }
  ];

  // emoji: particles drawn as emoji. Other trails are drawn with CSS (see .trail-* styles).
  const trails = [
    { id: 'smoke', name: 'Puffy Smoke', icon: '💨', cost: 0 },
    { id: 'fire', name: 'Fire Trail', icon: '🔥', cost: 300 },
    { id: 'bubbles', name: 'Bubbles', icon: '🫧', cost: 750 },
    { id: 'sparkle', name: 'Sparkles', icon: '✨', cost: 750 },
    { id: 'stars', name: 'Star Trail', icon: '⭐', cost: 900, emoji: ['⭐', '🌟'] },
    { id: 'music', name: 'Music Trail', icon: '🎶', cost: 900, emoji: ['🎵', '🎶'] },
    { id: 'snow', name: 'Snowflakes', icon: '❄️', cost: 900, emoji: ['❄️', '❄️'] },
    { id: 'flowers', name: 'Flower Trail', icon: '🌸', cost: 900, emoji: ['🌸', '🌼'] },
    { id: 'lightning', name: 'Lightning', icon: '⚡', cost: 1100 },
    { id: 'hearts', name: 'Hearts', icon: '💗', cost: 1100, emoji: ['💗', '💖'] },
    { id: 'confetti', name: 'Confetti', icon: '🎊', cost: 1300 },
    { id: 'plasma', name: 'Plasma Beam', icon: '🔷', cost: 1300 },
    { id: 'candy', name: 'Candy Stripe', icon: '🍬', cost: 1500 },
    { id: 'rainbow', name: 'Rainbow', icon: '🌈', cost: 1700 },
    { id: 'lava', name: 'Lava Drip', icon: '🌋', cost: 2000 },
    { id: 'pixel', name: 'Pixel Blocks', icon: '🟪', cost: 2500 },
    { id: 'galaxy', name: 'Galaxy Dust', icon: '🌌', cost: 3500 },
    { id: 'aurora', name: 'Aurora Lights', icon: '🌠', cost: 6000 },
    { id: 'dragonFire', name: 'Dragon Fire', icon: '🐉', cost: 10000, emoji: ['🔥', '🔥'] },
    { id: 'supernova', name: 'Supernova Blast', icon: '💥', cost: 20000, emoji: ['✨', '💫'] },
    // Drawn (animated art) trails
    { id: 'warp', name: 'Warp Speed', icon: '💨', cost: 1200, art: true },
    { id: 'ribbon', name: 'Silk Ribbons', icon: '🎀', cost: 1800, art: true },
    { id: 'helix', name: 'Double Helix', icon: '🧬', cost: 3000, art: true },
    { id: 'neonWave', name: 'Neon Wave', icon: '〰️', cost: 6500, art: true },
    { id: 'shootingStars', name: 'Shooting Stars', icon: '🌠', cost: 7500, art: true },
    { id: 'afterimage', name: 'Afterimage', icon: '👥', cost: 8000, art: true },
    { id: 'electric', name: 'Electric Storm', icon: '⚡', crystals: 9, art: true },
    { id: 'phoenix', name: 'Phoenix Flame', icon: '🐦‍🔥', crystals: 12, art: true },
    // Cute drawn trails
    { id: 'loveHearts', name: 'Floating Hearts', icon: '💗', cost: 1500, art: true },
    { id: 'pastelRainbow', name: 'Pastel Rainbow', icon: '🌈', cost: 2200, art: true },
    { id: 'petals', name: 'Blossom Petals', icon: '🌸', cost: 3500, art: true },
    { id: 'glitter', name: 'Glitter Dust', icon: '✨', cost: 4800, art: true },
    { id: 'butterflies', name: 'Butterfly Flutter', icon: '🦋', cost: 7000, art: true },
    { id: 'cometTail', name: 'Comet Tail', icon: '☄️', streak: 7 },
    { id: 'streakFlames', name: 'Streak Flames', icon: '🔥', streak: 45, emoji: ['🔥', '⭐'] },
    { id: 'goldenStars', name: 'Golden Stars', icon: '🌟', streak: 75, emoji: ['🌟', '💛'] },
    { id: 'confettiTrain', name: 'Confetti Train', emoji: ['🚃', '🎊'], crystals: 5 },
    { id: 'fairyDust', name: 'Fairy Dust', icon: '🧚', crystals: 8, art: true },
    { id: 'crystalShards', name: 'Crystal Shards', emoji: ['💠', '💎'], crystals: 6 }
  ];

  const TIERS = [
    { id: 'common', name: 'Common', max: 500 },
    { id: 'rare', name: 'Rare', max: 2000 },
    { id: 'epic', name: 'Epic', max: 6000 },
    { id: 'legendary', name: 'Legendary', max: Infinity }
  ];
  function tierOf(item) {
    if (item.crystals) return { id: 'cosmic', name: 'Cosmic' };
    if (item.streak) return { id: 'streak', name: 'Streak reward' };
    return TIERS.find((t) => item.cost <= t.max);
  }

  const milestones = [
    { days: 3, bonus: 50, rewards: [['colour', 'comet']], title: '3-day streak' },
    { days: 7, bonus: 100, rewards: [['decoration', 'medal'], ['trail', 'cometTail']], title: '7-day streak' },
    { days: 14, bonus: 200, rewards: [['driver', 'dragon'], ['colour', 'nebula']], title: '14-day streak' },
    { days: 30, bonus: 500, rewards: [['colour', 'legend'], ['decoration', 'crown']], title: '30-day streak' },
    // Big streaks also give 💠 crystals and 🛡️ Streak Shields
    { days: 21, bonus: 300, crystals: 1, rewards: [['colour', 'blazingStreak'], ['driver', 'eagle']], title: '21-day streak' },
    { days: 45, bonus: 600, crystals: 2, shields: 1, rewards: [['decoration', 'trophy'], ['trail', 'streakFlames']], title: '45-day streak' },
    { days: 60, bonus: 800, crystals: 3, rewards: [['colour', 'eternalFlame'], ['driver', 'streakElf']], title: '60-day streak' },
    { days: 75, bonus: 1000, crystals: 4, shields: 1, rewards: [['decoration', 'flameCrown'], ['trail', 'goldenStars']], title: '75-day streak' },
    { days: 90, bonus: 2000, crystals: 5, rewards: [['colour', 'streakGold'], ['decoration', 'goldAura']], title: '90-day streak' }
  ];

  const firstNames = ['Zara', 'Max', 'Nova', 'Raj', 'Luna', 'Bo', 'Sami', 'Ollie', 'Pip', 'Kai', 'Mia', 'Gus',
    'Tia', 'Quinn', 'Jada', 'Sam', 'Zoe', 'Leo', 'Ava', 'Finn', 'Isla', 'Theo', 'Ruby', 'Omar', 'Priya',
    'Hugo', 'Ivy', 'Noah', 'Aria', 'Eli', 'Maya', 'Arlo', 'Freya', 'Kofi', 'Mei', 'Ezra', 'Lola', 'Yusuf'];
  const titles = ['Captain', 'Zippy', 'Astro', 'Rocket', 'Blaze', 'Star', 'Orbit', 'Cosmo', 'Meteor', 'Galaxy',
    'Twinkle', 'Jet', 'Turbo', 'Comet', 'Nebula', 'Sparky', 'Lunar', 'Solar', 'Zoom', 'Pilot'];

  /** Perks bought with Cosmic Crystals. */
  const perks = [
    { id: 'shield', name: 'Streak Shield', icon: '🛡️', crystals: 3, max: 2,
      desc: 'Keeps your daily streak safe if you miss a day. It is used up automatically.' }
  ];

  function byId(list, id) { return list.find((x) => x.id === id) || list[0]; }

  /**
   * Decorations can be stacked, one per layer: a body pattern, a sticker, a face, something on
   * top (hats/ears), wings, boosters, a nose and an aura. Items on the same layer would cover each
   * other, so equipping one swaps out the other. Boosters sit where hats and ears go, so they
   * clash with the 'head' layer too.
   */
  function decoList(v) {
    if (Array.isArray(v)) return v.filter((id) => id && id !== 'none');
    return v && v !== 'none' ? [v] : [];
  }
  function decoClash(a, b) {
    const A = byId(decorations, a), B = byId(decorations, b);
    if (!A.layer || !B.layer) return false;
    return A.layer === B.layer || (A.clash || []).includes(B.layer) || (B.clash || []).includes(A.layer);
  }
  /** Add a decoration, taking off anything it would cover. 'none' takes everything off. */
  function addDeco(list, id) {
    if (id === 'none') return [];
    return decoList(list).filter((d) => d !== id && !decoClash(d, id)).concat(id);
  }

  // Themed bundles: items that look great together.
  const bundles = [
    { id: 'galaxy', name: 'Galaxy Explorer', icon: '🌌', items: [['colour', 'galaxy'], ['decoration', 'stars'], ['decoration', 'planet'], ['decoration', 'antenna'], ['driver', 'wizard'], ['trail', 'galaxy']] },
    { id: 'fire', name: 'Fire Blaster', icon: '🔥', items: [['colour', 'lava'], ['decoration', 'flames'], ['decoration', 'lightning'], ['decoration', 'boosters'], ['driver', 'lion'], ['trail', 'fire']] },
    { id: 'forest', name: 'Enchanted Forest', icon: '🌳', items: [['colour', 'slime'], ['decoration', 'flower'], ['decoration', 'wings'], ['driver', 'fairy'], ['trail', 'sparkle']] },
    { id: 'sea', name: 'Under the Sea', icon: '🌊', items: [['colour', 'ocean'], ['decoration', 'dots'], ['decoration', 'eyes'], ['driver', 'shark'], ['trail', 'bubbles']] },
    { id: 'sweet', name: 'Sweet Treats', icon: '🍭', items: [['colour', 'candy'], ['decoration', 'heart'], ['decoration', 'bunnyEars'], ['driver', 'bunny'], ['trail', 'candy']] },
    { id: 'party', name: 'Party Time', icon: '🎉', items: [['colour', 'neon'], ['decoration', 'music'], ['decoration', 'propeller'], ['driver', 'monkey'], ['trail', 'confetti']] },
    { id: 'jungle', name: 'Jungle Safari', icon: '🐯', items: [['colour', 'tiger'], ['decoration', 'catEars'], ['decoration', 'smiley'], ['driver', 'tiger'], ['trail', 'flowers']] },
    { id: 'unicorn', name: 'Unicorn Dream', icon: '🦄', items: [['colour', 'rainbow'], ['decoration', 'unicornHorn'], ['decoration', 'halo'], ['decoration', 'stars'], ['driver', 'unicorn'], ['trail', 'rainbow']] },
    { id: 'superstar', name: 'Superstar', icon: '🌟', items: [['colour', 'gold'], ['decoration', 'stripes'], ['decoration', 'gem'], ['decoration', 'topHat'], ['driver', 'hero'], ['trail', 'stars']] },
    { id: 'dragon', name: 'Dragon Rider', icon: '🐉', items: [['colour', 'dragonScale'], ['decoration', 'zigzag'], ['decoration', 'dragonWings'], ['driver', 'dino'], ['trail', 'dragonFire']] },
    // Bundles with newer items
    { id: 'cutieFace', name: 'Cutie Face', icon: '🥰', items: [['colour', 'babyPink'], ['decoration', 'lashEyes'], ['decoration', 'kissLips'], ['decoration', 'heartPattern'], ['driver', 'bunny'], ['trail', 'loveHearts']] },
    { id: 'sillyFace', name: 'Silly Face', icon: '🤪', items: [['colour', 'yellow'], ['decoration', 'starEyes'], ['decoration', 'tongueOut'], ['decoration', 'antenna'], ['driver', 'monkey'], ['trail', 'confetti']] },
    { id: 'kitty', name: 'Kitty Cutie', icon: '😺', items: [['colour', 'babyPink'], ['decoration', 'heartPattern'], ['decoration', 'catEars'], ['decoration', 'kittyWhiskers'], ['driver', 'cat'], ['trail', 'loveHearts']] },
    { id: 'bakery', name: 'Sweet Bakery', icon: '🧁', items: [['colour', 'strawberryMilk'], ['decoration', 'pastelPolka'], ['decoration', 'cupcake'], ['decoration', 'bow'], ['driver', 'teddy'], ['trail', 'pastelRainbow']] },
    { id: 'blossom', name: 'Cherry Blossom', icon: '🌸', items: [['colour', 'sakura'], ['decoration', 'flowerCrown'], ['decoration', 'cuteSmile'], ['driver', 'swan'], ['trail', 'petals']] },
    { id: 'speed', name: 'Speed Racer', icon: '🏎️', items: [['colour', 'sunsetSplit'], ['decoration', 'stripes'], ['decoration', 'racingNumber'], ['driver', 'fox'], ['trail', 'warp']] },
    { id: 'monster', name: 'Sea Monster', icon: '🦑', items: [['colour', 'mermaid'], ['decoration', 'scales'], ['decoration', 'sharkTeeth'], ['driver', 'octopus'], ['trail', 'bubbles']] },
    { id: 'cyber', name: 'Cyber Tech', icon: '🤖', items: [['colour', 'neon'], ['decoration', 'circuit'], ['decoration', 'drill'], ['driver', 'robot'], ['trail', 'neonWave']] },
    { id: 'cloud', name: 'Cloud Nine', icon: '☁️', items: [['colour', 'plainWhite'], ['decoration', 'angelWings'], ['decoration', 'cuteSmile'], ['decoration', 'cloudPuffs'], ['driver', 'chick'], ['trail', 'sparkle']] },
    { id: 'wizard', name: 'Wizard Academy', icon: '🧙', items: [['colour', 'grape'], ['decoration', 'starBadge'], ['decoration', 'wizardHat'], ['driver', 'owl'], ['trail', 'shootingStars']] },
    { id: 'fairy', name: 'Fairy Garden', icon: '🧚', items: [['colour', 'lavender'], ['decoration', 'rainbowStripe'], ['decoration', 'fairyWings'], ['decoration', 'cuteSmile'], ['driver', 'butterfly'], ['trail', 'butterflies']] },
    { id: 'princess', name: 'Royal Princess', icon: '👸', items: [['colour', 'roseGold'], ['decoration', 'heartPattern'], ['decoration', 'tiara'], ['decoration', 'starBadge'], ['driver', 'princess'], ['trail', 'glitter']] },
    // Cosmic bundles: a mix of 💠 Cosmic items and ⭐ items
    { id: 'prismParty', name: 'Prism Party', icon: '🪩', items: [['colour', 'prism'], ['decoration', 'music'], ['decoration', 'rainbowAura'], ['driver', 'peacock'], ['trail', 'confettiTrain']] },
    { id: 'orbit', name: 'Orbit Explorer', icon: '🪐', items: [['colour', 'galaxy'], ['decoration', 'stars'], ['decoration', 'antenna'], ['decoration', 'orbitRings'], ['driver', 'alien'], ['trail', 'crystalShards']] },
    { id: 'storm', name: 'Storm Chaser', icon: '🌩️', items: [['colour', 'starlight'], ['decoration', 'circuit'], ['decoration', 'boosters'], ['driver', 'robot'], ['trail', 'electric']] },
    { id: 'moonDream', name: 'Moon Dreamer', icon: '🌙', items: [['colour', 'pastelDream'], ['decoration', 'cuteSmile'], ['decoration', 'flowerCrown'], ['decoration', 'moonBuddy'], ['driver', 'bunny'], ['trail', 'fairyDust']] },
    { id: 'hearts', name: 'Queen of Hearts', icon: '💖', items: [['colour', 'roseGold'], ['decoration', 'heartPattern'], ['decoration', 'tiara'], ['decoration', 'heartAura'], ['driver', 'princess'], ['trail', 'loveHearts']] },
    { id: 'phoenixRise', name: 'Phoenix Rising', icon: '🔥', items: [['colour', 'eclipse'], ['decoration', 'cracks'], ['decoration', 'flameAura'], ['driver', 'lion'], ['trail', 'phoenix']] },
    { id: 'viking', name: 'Viking Voyage', icon: '⚔️', items: [['colour', 'fireice'], ['decoration', 'hexes'], ['decoration', 'vikingHorns'], ['decoration', 'wings'], ['driver', 'lion'], ['trail', 'helix']] }
  ];

  window.Catalog = {
    colours, decorations, drivers, trails, milestones, firstNames, titles, tierOf,
    bundles, decoList, decoClash, addDeco, perks,
    slots: { colour: colours, decoration: decorations, driver: drivers, trail: trails },
    slotNames: { colour: 'Colour', decoration: 'Decoration', driver: 'Driver', trail: 'Trail' },
    get(slot, id) { return byId(this.slots[slot], id); },
    randomRocket() {
      const pick = (arr) => { arr = arr.filter((i) => !i.crystals); return arr[Math.floor(Math.random() * arr.length)]; };
      return {
        colour: pick(colours).id,
        decoration: [pick(decorations).id],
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
