# Stick Fighter

An animated stick-figure dojo fighting game built on Rock/Paper/Scissors mechanics.

**Play live:** [https://stickfighter.bernardi.games](https://stickfighter.bernardi.games)

## How to Play

Each round, choose one of three martial-arts attacks while your CPU opponent selects one at random:

| Attack | Shortcut | Beats | Loses To |
| --- | :---: | --- | --- |
| **Power Punch** | `1` | Flying Kick | Low Sweep |
| **Flying Kick** | `2` | Low Sweep | Power Punch |
| **Low Sweep** | `3` | Power Punch | Flying Kick |

- **Damage:** Both fighters start with **100 HP**. Winning a round deals **25 HP** damage to the loser.
- **Clash:** Picking the same attack triggers a mid-ring clash with **0 damage**.
- **Knockout & Rematch:** Emptying a fighter's health bar ends the match and opens a **Play Again** prompt that resets both health bars for a new fight.
- **Win Streaks:** Your **Current Streak** is tracked for the active session (resetting on a loss), while your **Best Record** is persisted across launches in `localStorage`.

## Features

- Articulated SVG stick-figure fighters with distinct windup, punch, airborne flying kick, crouching low sweep, clash, hit recoil, victory, and K.O. animations.
- Impact starbursts, floating damage callouts, trailing health-bar damage indicators, and kabuki intro + synthesized Web Audio impact/match sound effects (with a **Mute SFX** toggle).
- Keyboard controls (`1`, `2`, `3`), screen-reader status announcements, and `prefers-reduced-motion` support.
- Zero external runtime dependencies or build step required.

## Running Locally

Open `index.html` directly in any modern browser, or start the included local server:

```bash
npm start
```

Then visit `http://127.0.0.1:4173`.

## Running Tests

Requires Node.js (uses the built-in `node:test` runner):

```bash
npm test
```

## Project Structure

```text
.
├── index.html                              # Main HTML layout, arena SVG, and Play Again modal
├── styles.css                              # Ink-dojo theme, layout, transitions, and reduced-motion styles
├── favicon.svg                             # Stick-fighter browser tab icon
├── wrangler.jsonc                          # Cloudflare Workers Static Assets & custom domain config
├── .assetsignore                           # Files excluded from static asset uploads
├── src/
│   ├── game-engine.js                      # RPS matchup rules, HP/KO logic, and streak persistence
│   ├── stick-figure.js                     # Articulated SVG stick-figure rig, poses, and VFX
│   ├── sound.js                            # Kabuki new-game audio and Web Audio SFX synthesizer
│   ├── app.js                              # UI controller, keyboard shortcuts, and dialog orchestration
│   └── freesound_community-kabuki-104876.mp3
├── scripts/
│   └── serve.js                            # Lightweight local static server
└── test/
    ├── app.test.js                         # UI visibility tests for the mute icons and Play Again button
    └── game-engine.test.js                 # Unit tests for matchups, damage, KOs, and streak persistence
```

## Deployment

Pushes to `main` are automatically deployed to Cloudflare Workers Static Assets and served at [https://stickfighter.bernardi.games](https://stickfighter.bernardi.games).

## License

MIT — see [LICENSE](LICENSE).
