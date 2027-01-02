# 🚀 Rocket Maths Racers

A colourful space racing game for primary school students. Answer mental maths questions to power your rocket past computer-controlled opponents!

No server or install: it's a plain static website. Players log in with a username and password, and each player's progress is saved in the browser's local storage on that device.

## Play

Open `index.html` through any static web server, for example:

```bash
python3 -m http.server 8765
```

Then visit http://localhost:8765. It also works on GitHub Pages, Netlify or similar static hosting.

## Features

- **Player accounts**: a "Who's playing?" screen with each player's rocket, sign-up with a username and password, an optional "stay logged in", a forgotten-password reset behind a grown-up check, and password changes. Passwords are stored only as salted PBKDF2-SHA256 hashes. Accounts live on the device, so there's no email and no server.
- **Progress that survives updates**: saves are versioned and upgraded automatically when the save format changes (`MIGRATIONS` in `js/storage.js`). Rocket parts removed in an update fall back safely, and new free items unlock automatically. A backup copy is taken on every load and used if the main save is ever damaged. The game asks the browser for persistent storage, and players can download or load a backup file in Settings. Progress saved before accounts existed can be brought into a new account.

- **Maths skills**: addition (to 10, single-digit, double-digit with/without carrying, mixed), subtraction (within 10, single-digit, double-digit with/without borrowing, mixed), multiplication (tables, single-digit, mixed), division (basic, remainders, mixed), missing numbers (fill-in-the-blank like 4 + ? = 10, for + − × ÷), Friends of Ten (the number pairs that make 10: 10 − 3 = ?, 6 + ? = 10, or both mixed) and mixed practice sets. The addition, subtraction, multiplication and division sections only ask straight questions like 4 + 6 = ?; fill-in-the-blank questions live in Missing Numbers. Everything is pitched for mental maths: multiplication and division never go past the 12 × 12 tables, and the double-digit sections only ever use numbers from 10 to 99 (both numbers and the answer), getting harder with bigger tens. Mixed addition, Mixed subtraction, Add & subtract and Everything mixed also include 3-digit ± 2-digit questions (from 342 + 25 with no carrying up to 365 + 48 or 423 − 58 across a hundred) to pull the ideas together; these start from the player's double-digit AUTO level. Every question is randomly generated, with recent repeats avoided.
- **Difficulty**: Easy, Medium, Hard and **AUTO**. AUTO tracks each skill separately and adjusts gradually from a rolling window of accuracy, speed relative to the expected time, consistency and signs of guessing (very fast answers with patchy accuracy). Levels are shown as Developing → Progressing → Confident → Advanced and are remembered between sessions.
- **Race modes**: timed (30 s / 1 min / 2 min) or question count (10 / 20 / 30), plus a relaxed Maths Practice mode with no opponents.
- **Racing**: correct answers move you forward and faster answers give a bigger boost, but accuracy dominates (a wrong answer gives no progress and resets your combo). There are 4–5 randomised bots whose skill is balanced around the player's own typical pace and accuracy, so races are competitive but winnable.
- **Number pad and keyboard**: digits, Backspace, Enter, and Delete/Esc to clear. In remainder questions, use `R` or Space for the remainder.
- **Results**: podium, place, accuracy, times, points breakdown and personal-best comparisons.
- **Rocket Garage**: 218 29 items across colours (solid, two-tone, striped, glowing and animated swirls), decorations (stickers, animal ears, unicorn horn, propeller, halo, dragon wings, plus hand-drawn art like Dragon Scales, Circuit Board, Shark Teeth, Wizard Hat, Super Drill, Butterfly and Angel Wings, an orbiting Moon Buddy and a flickering Flame Aura, and faces: 9 pairs of eyes like Sparkly, Heart, Star, Sleepy and Cool Shades, and 10 mouths like Rosy Smile, Big Grin, Cheeky Tongue, Lipstick Kiss, Vampire Fangs and a Fancy Moustache), drivers and trails (including animated drawn trails: Warp Speed, Silk Ribbons, Double Helix, Neon Wave, Shooting Stars, Afterimage, Electric Storm and Phoenix Flame). Items are grouped into Common, Rare, Epic and Legendary tiers: Common items take 1–2 races, Rare 3–7, Epic 10–20 and Legendary 30–90 races (up to 25,000 points), and the garage shows a "next goal" progress bar. Players can star up to 6 items as goals: they show with progress bars in the garage, on the main menu and after every race, and light up when they can be unlocked. Decorations stack, one of each kind (pattern, sticker, eyes, mouth, hat/ears, wings, boosters, nose, aura); items that would cover each other swap out. Any item can be tried on before buying, and leaving the garage while trying things on asks to buy them all or discard. A Bundles tab has  themed sets (Galaxy Explorer, Fire Blaster, Kitty Cutie, Cutie Face, Silly Face, Royal Princess, Fairy Garden, Cyber Tech and more), including 6 Cosmic bundles that cost points and crystals: buy pieces one at a time or the whole set for the total cost of what's left. Everything is unlocked with points earned by playing (never real money), plus exclusive streak rewards.
- **✏️ Working area**: during a race the player can open a squared-paper pad over the track and write their working with a finger or stylus (three pen colours, a rubber and Clear; a stylus ignores a resting palm). It is wiped for every question and copies the question at the top. It opens by itself for carrying, borrowing, 3-digit and remainder questions (switch this off in Settings, or close it during a race); for other questions the ✏️ Working button opens it.
- **Realistic timing**: each kind of question has a typical answer time for a confident primary student (e.g. about 2s for 8 + 2, 3–4s for times tables, about 7s for 2-digit carrying, about 8s for 2-digit borrowing, 8–10s for 3-digit ± 2-digit). These set the speed bonus, the bots' pace, AUTO levelling and the rushed-guess check.
- **Mastered skills**: mastery is judged per difficulty level (the AUTO scale, with Easy = 2.5, Medium = 5, Hard = 8). A level is mastered when the player's last 6 races at it (or one level below, since AUTO nudges players up), over at least 2 different days, are all 90%+ right (95%+ on average), with answer times levelled off near their own best and no longer clearly speeding up. Skills whose questions barely change with level (Friends of Ten, adding and taking away within 10) count all levels together. Races at that level or any easier one (AUTO's current level, or a fixed difficulty) give fewer stars each time in a row: 70% of the race stars, then 60%, 50%, 40% and 30% from then on, but never fewer than 75 stars (e.g. 250 → 175, 150, 125, 100, 75), with a 👑 Mastered tag showing the current share. The latest 6 races are counted further back if needed to cover 2 days, so lots of play in one day doesn't undo mastery. Coming back after 3+ days away is a 🔁 review race with full stars, and the count starts again. Quest and streak rewards are never reduced.
- **Daily streak**: calendar, longest streak, and milestone rewards at 3, 7, 14, 21, 30, 45, 60, 75 and 90 days (based on local calendar dates). Streaks of 21 days or more also give 💠 crystals, and the 45- and 75-day rewards include a 🛡️ Streak Shield (these can stack past the shop limit of 2, e.g. 3 / 2).
- **Daily quests**: 3 new quests every day after midnight. After their first 10 games, players get one effort quest (answers right today, points today, answers right in a kind of maths, or tricky questions like carrying and remainders) and two challenge quests (win at your level, win 2–3 in a row, answer about 10% faster than your usual speed, an accuracy target, answers right in a row, go up an AUTO level, or beat a personal best). Challenge quests only count in races of 8+ questions at the player's own level: AUTO, or a fixed difficulty not far below what they can do (someone who wins on Medium can't use Easy), and not on a 👑 mastered skill. Quests about the 🎲 Mixed section only come up once the player has a 👑 mastered skill in every other section. Every quest has a ❓ button that explains it in simple words, including which games count. Targets come from the player's own recent games, so they are doable but a stretch. Each quest gives 75 ⭐; finishing all 3 gives 200 ⭐ and a 💠 Cosmic Crystal.
- **Cosmic Crystals 💠**: spent in the Crystal Shop on 🛡️ Streak Shields (protect the streak for a missed day, hold up to 2) and 10 Cosmic items (5–12 💠): animated colours, Orbit Rings, Rainbow Aura, Confetti Train and Crystal Shards trails, a Peacock Pilot and "My Own Driver", which uses the player's own picture or any emoji (pictures stay on the device). Players keep a collection of their own drivers and tap one to switch; extra driver slots cost 💠 4 each (up to 8).
- **Stats**: totals, accuracy and speed charts, most-practised skills, AUTO skill levels and personal bests.
- **Settings**: separate sound-effect and music controls (all audio is synthesised with Web Audio), an animations toggle, player name, a saved-progress summary, and a reset with a two-step confirmation.

## Publishing updates

Every commit is stamped with a new version by `.githooks/pre-commit`, which runs `tools/bump-version.py`. Enable the hook once per clone with `git config core.hooksPath .githooks`. The stamp adds `?v=<version>` to every CSS/JS file and writes `version.json`. When the game opens, or comes back to the foreground, it compares itself with `version.json` and reloads if it is out of date. Browsers like iPad Safari that keep old copies of files therefore always get the newest game, and saved progress is untouched.

## Code layout

| File | Purpose |
| --- | --- |
| `index.html` | All screens |
| `css/style.css` | Styling, animations, responsive layout |
| `js/accounts.js` | Device accounts, password hashing, sessions |
| `js/login.js` | Login / sign-up screen |
| `js/storage.js` | Per-player save data, migrations, backups, daily-streak dates |
| `js/audio.js` | Synthesised sound effects, music and engine |
| `js/catalog.js` | Rocket parts, costs, streak rewards, bot names |
| `js/rocket.js` | SVG rocket renderer |
| `js/questions.js` | Question generators and answer checking |
| `js/adaptive.js` | AUTO difficulty model |
| `js/starfield.js` | Animated background |
| `js/race.js` | Race engine, bots, timers |
| `js/quests.js` | Daily quests: personalised targets, progress and rewards |
| `js/screens.js` | Menu, results, garage, streak, stats, settings |
| `js/app.js` | Navigation, setup, rewards, helpers |
