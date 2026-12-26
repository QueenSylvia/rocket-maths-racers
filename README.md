# 🚀 Rocket Maths Racers

A colourful space racing game for primary school students. Answer mental maths questions to power your rocket past computer-controlled opponents!

No account, no server, no install: it's a plain static website. All progress is saved in the browser's local storage on that device.

## Play

Open `index.html` through any static web server, for example:

```bash
python3 -m http.server 8765
```

Then visit http://localhost:8765. It also works on GitHub Pages, Netlify or similar static hosting.

## Features

- **Maths skills**: addition (to 10, single-digit, double-digit with/without carrying, mixed), subtraction (within 10, single-digit, double-digit with/without borrowing, mixed), multiplication (tables, single-digit, mixed), division (basic, remainders, mixed) and mixed practice sets. Every question is randomly generated, with recent repeats avoided.
- **Difficulty**: Easy, Medium, Hard and **AUTO**. AUTO tracks each skill separately and adjusts gradually from a rolling window of accuracy, speed relative to the expected time, consistency and signs of guessing (very fast answers with patchy accuracy). Levels are shown as Developing → Progressing → Confident → Advanced and are remembered between sessions.
- **Race modes**: timed (30 s / 1 min / 2 min) or question count (20 / 30), plus a relaxed Maths Practice mode with no opponents.
- **Racing**: correct answers move you forward and faster answers give a bigger boost, but accuracy dominates (a wrong answer gives no progress and resets your combo). There are 4–5 randomised bots whose skill is balanced around the player's own typical pace and accuracy, so races are competitive but winnable.
- **Number pad and keyboard**: digits, Backspace, Enter, and Delete/Esc to clear. In remainder questions, use `R` or Space for the remainder.
- **Results**: podium, place, accuracy, times, points breakdown and personal-best comparisons.
- **Rocket Garage**: 118 items across colours (solid, two-tone, striped, glowing and animated swirls), decorations (stickers, animal ears, unicorn horn, propeller, halo, dragon wings and more), drivers and trails. Items are grouped into Common, Rare, Epic and Legendary tiers that cost up to 5,000 points, and the garage shows a "next goal" progress bar. Everything is unlocked with points earned by playing (never real money), plus exclusive streak rewards.
- **Daily streak**: calendar, longest streak, and milestone rewards at 3, 7, 14 and 30 days (based on local calendar dates).
- **Stats**: totals, accuracy and speed charts, most-practised skills, AUTO skill levels and personal bests.
- **Settings**: separate sound-effect and music controls (all audio is synthesised with Web Audio), an animations toggle, player name, a saved-progress summary, and a reset with a two-step confirmation.

## Code layout

| File | Purpose |
| --- | --- |
| `index.html` | All screens |
| `css/style.css` | Styling, animations, responsive layout |
| `js/storage.js` | Local save data and daily-streak dates |
| `js/audio.js` | Synthesised sound effects, music and engine |
| `js/catalog.js` | Rocket parts, costs, streak rewards, bot names |
| `js/rocket.js` | SVG rocket renderer |
| `js/questions.js` | Question generators and answer checking |
| `js/adaptive.js` | AUTO difficulty model |
| `js/starfield.js` | Animated background |
| `js/race.js` | Race engine, bots, timers |
| `js/screens.js` | Menu, results, garage, streak, stats, settings |
| `js/app.js` | Navigation, setup, rewards, helpers |
