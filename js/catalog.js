/* Rocket parts, unlock costs, streak rewards and opponent names. */
(function () {
  'use strict';

  // cost: points needed to unlock. streak: days of longest streak needed instead.
  const colours = [
    { id: 'red', name: 'Rocket Red', body: '#ff4d4d', accent: '#ffd23f', cost: 0 },
    { id: 'blue', name: 'Sky Blue', body: '#3fa9ff', accent: '#ffffff', cost: 0 },
    { id: 'lime', name: 'Lime Zoom', body: '#7ed957', accent: '#1f7a3a', cost: 0 },
    { id: 'yellow', name: 'Sunny Yellow', body: '#ffd23f', accent: '#ff7b00', cost: 100 },
    { id: 'purple', name: 'Purple Pop', body: '#9b5de5', accent: '#f15bb5', cost: 150 },
    { id: 'orange', name: 'Orange Blast', body: '#ff8c42', accent: '#3d348b', cost: 150 },
    { id: 'pink', name: 'Bubblegum', body: '#ff70a6', accent: '#ffe66d', cost: 200 },
    { id: 'teal', name: 'Teal Wave', body: '#00c2a8', accent: '#ffef5e', cost: 200 },
    { id: 'mint', name: 'Mint Choc', body: '#98f5e1', accent: '#6b4226', cost: 250 },
    { id: 'fireice', name: 'Fire & Ice', gradient: ['#ff5e3a', '#ff9a3a', '#3fa9ff'], accent: '#ffffff', cost: 300 },
    { id: 'candy', name: 'Candy Cloud', gradient: ['#ff9a9e', '#fecfef', '#a1c4fd'], accent: '#ff4d8d', cost: 400 },
    { id: 'galaxy', name: 'Galaxy', gradient: ['#2b1055', '#7597de', '#d16ba5'], accent: '#ffd23f', cost: 450 },
    { id: 'lava', name: 'Lava Flow', gradient: ['#ff1e1e', '#ff8c00'], accent: '#2d2d2d', cost: 500 },
    { id: 'ocean', name: 'Deep Ocean', gradient: ['#00c6fb', '#005bea'], accent: '#a8ff78', cost: 500 },
    { id: 'gold', name: 'Golden Star', gradient: ['#fff1a8', '#f9d423', '#e6a100'], accent: '#ffffff', cost: 800 },
    { id: 'rainbow', name: 'Rainbow', gradient: ['#ff4d4d', '#ffd23f', '#7ed957', '#3fa9ff', '#9b5de5'], accent: '#ffffff', cost: 1200 },
    { id: 'comet', name: 'Comet Silver', gradient: ['#ffffff', '#c9d6ff', '#8e9eab'], accent: '#5ee7ff', streak: 3 },
    { id: 'nebula', name: 'Nebula', gradient: ['#7f00ff', '#e100ff', '#00f5d4'], accent: '#00f5d4', streak: 14 },
    { id: 'legend', name: 'Cosmic Legend', gradient: ['#000428', '#ffd700', '#ff00cc'], accent: '#ffd700', streak: 30 }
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
    { id: 'antenna', name: 'Space Antenna', icon: '📡', cost: 250 },
    { id: 'checker', name: 'Chequered', icon: '🏎️', cost: 300 },
    { id: 'wings', name: 'Super Wings', icon: '🪽', cost: 350 },
    { id: 'medal', name: 'Gold Medal', icon: '🏅', streak: 7 },
    { id: 'crown', name: 'Royal Crown', icon: '👑', streak: 30 }
  ];

  const drivers = [
    { id: 'astronaut', name: 'Astronaut', emoji: '🧑‍🚀', cost: 0 },
    { id: 'alien', name: 'Friendly Alien', emoji: '👽', cost: 0 },
    { id: 'robot', name: 'Robo Pilot', emoji: '🤖', cost: 100 },
    { id: 'cat', name: 'Space Cat', emoji: '🐱', cost: 150 },
    { id: 'dog', name: 'Space Dog', emoji: '🐶', cost: 150 },
    { id: 'octopus', name: 'Octo Captain', emoji: '🐙', cost: 200 },
    { id: 'frog', name: 'Frog Flyer', emoji: '🐸', cost: 200 },
    { id: 'monkey', name: 'Moon Monkey', emoji: '🐵', cost: 250 },
    { id: 'panda', name: 'Panda Pilot', emoji: '🐼', cost: 300 },
    { id: 'fox', name: 'Fox Flyer', emoji: '🦊', cost: 300 },
    { id: 'penguin', name: 'Penguin', emoji: '🐧', cost: 300 },
    { id: 'owl', name: 'Wise Owl', emoji: '🦉', cost: 350 },
    { id: 'ghost', name: 'Friendly Ghost', emoji: '👻', cost: 400 },
    { id: 'unicorn', name: 'Unicorn', emoji: '🦄', cost: 500 },
    { id: 'dino', name: 'Dino', emoji: '🦖', cost: 600 },
    { id: 'wizard', name: 'Star Wizard', emoji: '🧙', cost: 700 },
    { id: 'dragon', name: 'Star Dragon', emoji: '🐲', streak: 14 }
  ];

  const trails = [
    { id: 'smoke', name: 'Puffy Smoke', icon: '💨', cost: 0 },
    { id: 'fire', name: 'Fire Trail', icon: '🔥', cost: 150 },
    { id: 'bubbles', name: 'Bubbles', icon: '🫧', cost: 250 },
    { id: 'sparkle', name: 'Sparkles', icon: '✨', cost: 250 },
    { id: 'stars', name: 'Star Trail', icon: '⭐', cost: 300 },
    { id: 'hearts', name: 'Hearts', icon: '💗', cost: 350 },
    { id: 'plasma', name: 'Plasma Beam', icon: '🔷', cost: 400 },
    { id: 'rainbow', name: 'Rainbow', icon: '🌈', cost: 500 },
    { id: 'cometTail', name: 'Comet Tail', icon: '☄️', streak: 7 }
  ];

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
    colours, decorations, drivers, trails, milestones, firstNames, titles,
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
