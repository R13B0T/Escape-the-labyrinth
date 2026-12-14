# Escape the Labyrinth

A web game for iPhone, iPad and desktop. Lead 2–4 explorers solo or share turns on one device.

[Play the web edition](https://r13b0t.github.io/Escape-the-labyrinth/) · [Original playtest](https://r13b0t.github.io/Escape-the-labyrinth/backup/index.html)

Tap an adjacent gold star to reveal a tile or a teal diamond to move. Both cost 1 AP. To inspect first, turn off Quick taps in the menu, or open your pack and choose Inspect a tile. Items go straight into your pack. On pedestals the Search shortcut changes to Place or Pedestal. The end of a turn resolves immediately. Open Menu → Dice & movement for rolls, rules and movement history.

Saves stay in the current browser on the current device. The web edition copies the original save on first use if available, then saves separately. Choose New game to set up another party.

- **Play:** open `Escape-the-Labyrinth.html` in Safari on iPhone or iPad. It's a single offline file, so add it to the Home Screen for full screen.
- **Rules:** [`Escape-the-Labyrinth-Rules.md`](Escape-the-Labyrinth-Rules.md)
- **New artwork:** [`ART-BRIEF.md`](ART-BRIEF.md)

## Project layout

| Path | What it is |
|---|---|
| `src/engine.js` | All game rules, with no DOM access. Used by the game and by the simulator, so balance numbers come from the same code people play. |
| `src/ui/*.js` | The web interface: the 3D board, HUD, dialogs and animations. Joined in file-name order. |
| `src/styles.css` | The tabletop visual design. Art slots are written `{{art:slot}}`. |
| `src/template.html` | The page shell. |
| `assets/` | Artwork, one file per slot. See the art brief. |
| `build.js` | Inlines the CSS, art and scripts into `Escape-the-Labyrinth.html`. |
| `sim/` | Bot players, the balance simulator and a UI stress test. |

## Commands

```sh
node build.js                  # rebuild Escape-the-Labyrinth.html after any change
node sim/run.js 1000 new       # win rates for the current rules (games per difficulty and player count)
node sim/run.js 1000 legacy    # approximate original v3 rules, for comparison
node sim/roles.js 1000         # win rate with each role in the party, plus spare rounds on wins
node sim/variants.js 400 Standard '{"a":{},"b":{"rescueCost":1}}'   # A/B a rule tweak
node sim/check.js               # CI balance gate: fails if win rates leave their target bands
node sim/ui-fuzz.js            # random games through the real page in headless Chromium, fails on any error
```

Rule tweaks live in `E.tuning` (rule switches) and `modes` (difficulty settings) at the top of `src/engine.js`. Change them, run the simulator, then rebuild.

## Latest balance run

See [`sim/RESULTS.md`](sim/RESULTS.md).

## GitHub Actions

- **Game checks** (`.github/workflows/checks.yml`) runs on every pull request and every push to `main`. It runs the balance gate (`sim/check.js`) and plays random games through the built page (`sim/ui-fuzz.js`). A red cross means a change broke balance or the interface.
- **Build and publish** (`.github/workflows/publish.yml`) runs when `src/`, `assets/` or `build.js` change on `main`. It rebuilds `Escape-the-Labyrinth.html` and commits it, so GitHub Pages always serves the latest game.
