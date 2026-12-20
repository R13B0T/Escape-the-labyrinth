# Escape the Labyrinth

A web game for iPhone, iPad and desktop. Lead 2–4 explorers solo or share turns on one device.

[Play the web edition](https://r13b0t.github.io/Escape-the-labyrinth/) · [Original playtest](https://r13b0t.github.io/Escape-the-labyrinth/backup/index.html)

[Previous web edition](https://r13b0t.github.io/Escape-the-labyrinth/classic/)

**New game** starts a standalone Intro, Standard or Expert maze. Pick a party and choose Solo or Pass & play. **Campaign** opens The Isles. Select an island to see its rule and reward. Each chapter has its own scenery. **Daily maze** resets worldwide at midnight AEST (UTC+10 year-round). Each date fixes every tile, trap, explorer starting square and Minotaur position. Active runs, replays and shared challenges keep their original date.

**Chapter times** start on the first action and continue when you leave. Each chapter keeps its fastest winning time locally, separately from stars and Daily records. Replaying a chapter generates a fresh maze with its locked team. The Rogue joins Cursed Catacombs, Briar Maze and Storm Watch, and Wednesday and Saturday Daily teams from 16 December 2026 AEST.

**Music** starts after your first tap. Menu has separate Music and Sound effects switches. Four stereo loops travel with the offline game. Home uses Main Menu 1 and The Isles uses Main Menu 2. Minotaur Hunt 2 plays continuously through exploration, player changes and hunts. Gate Opened 2 takes over for the final escape.

On mobile, **Add to Home Screen** opens installation help. Dismiss it with the × and reopen it from Menu. The book on Home opens the illustrated quick guide. The hunt briefing appears on new runs and can be reopened by tapping the hunt timer above the maze.

Tap a glowing dot to move or an eye to reveal. Both cost 1 AP. When Move or Reveal is the only action, one tap does it. Any other tile opens a ring of actions around it, fanned toward the board centre: Move, Force, Brace, Hack, Search, token placement and recall, role abilities and usable items, each with its cost. Gold buttons open more choices, such as Hack 90° or 180°, or a teammate to Heal or Guide. Heal and Rescue choices show each teammate’s hearts under their portrait. On tile shows everyone on that square with their health. Crowded menus spread inward to keep names and hearts on the board. Tap More to cycle through extra actions. Turn Quick taps off in the menu to open the ring for every tile. The red thread clears at the end of each turn. A gold arrow marks the active explorer. Each explorer’s base, portrait and pedestal tokens use their role colour, and each placed token shows its owner’s face. Choose Pack → Inspect a tile to open the ring for any destination. Search, Place token, Secure together, Escape and role abilities all live in the ring. Gold dots on your own tile mean it has actions; cyan dots mean a key one such as Place, Secure or Escape. Forced crossings and joint placements show banked progress as pips with a line such as “Pay 1 now · 1 later”, and a gold tag marks a part-paid crossing on the board. The bottom bar holds only your explorer, Pack and End turn. Ending a turn with AP left asks first; Keep playing is the large button, so a double tap cannot end the turn by accident. Search costs 1 AP. The result stays on screen until dismissed. It shows the item and who received it, warns of a curse or confirms nothing was found. Items found this way cost 0 AP to use, even after spending your last AP. The Mariner’s three starting Picks and the Oracle’s three starting Torches still cost 1 AP each. Tap Pack and your items fan out in a ring above it, each with its count top right and cost underneath. Tap one to use it. The ring also offers token recall and Inspect a tile. Portraits under your name and role show the next turns in order, with a Minotaur marker where the hunt falls; only the icons that fit are shown. Tap the scroll for dice and movement history. Tap the round counter for the party view: secured, gate and next-rotation tiles, then a card per explorer with health, tokens and location.

If Repel fails, dismiss **Repel failed** to continue. A successful Repel moves the large Minotaur or removes a roamer. The roll stays in Dice & movement.

The Rogue can permanently disarm one marked trap per turn for 2 AP. Any explorer can use a Trap Disabler found through Search for 0 AP. Both work on your tile or one tile directly beside it.

The Control Freak can **Guide** a teammate on the same or an adjacent tile. Choose one ordinary action, including Reveal, Brace, Search or using their Pack. You pay the AP. The teammate uses their own position, inventory and tokens. Their role ability stays locked. Select Guide again for another action.

New players see **Play the tutorial** on Home: a short guided game on a fixed training maze where a coach spotlights one action at a time (move, reveal, place a token, end the turn, search, use an item, hack). Other taps are held back, the lesson is never saved and any saved run is left untouched. Replay it from the menu or How to play.

The **menu** is a hub: a Resume (in game) or Continue (on Home) card for the saved run, big tiles for New game, Campaign, Daily maze and Home or Tutorial, chips for Learn and Progress, settings as toggle tiles, and Update, Add to Home Screen and Export playtest in a quiet footer. Pass & play is hidden for now; every new run is solo.

The illustrated **What’s new** bulletin opens on every load for returning players until they tick Mark as read. A first visit counts as read. Reopen it from the menu.

The game copies a compatible existing run and campaign record on first use in the same browser. The new save is separate from the previous web edition. **Menu → Names** gives each character type its own name. It sticks to that character in every new game, campaign chapter and Daily maze, and editing a name on the New game screen saves it too. Leave a box empty for the default. One run is active at a time. Starting a replacement asks for confirmation and keeps earned progress.

- **Play:** open `Escape-the-Labyrinth.html` in Safari on iPhone or iPad. It's a single offline file, so add it to the Home Screen for full screen.
- **Rules:** [`Escape-the-Labyrinth-Rules.md`](Escape-the-Labyrinth-Rules.md)
- **Classic artwork:** [`ART-BRIEF.md`](ART-BRIEF.md)

## Project layout

| Path | What it is |
|---|---|
| `src/engine.js` | All game rules, with no DOM access. Used by the game and by the simulator, so balance numbers come from the same code people play. |
| `src/isles/*.js` | Current game interface, campaigns, audio and turn animation. Loaded in filename order. |
| `src/isles/index.html`, `src/isles/styles.css` | Current page and visual design. |
| `assets/isles/` | Graphics, typefaces and licences. Blender source in `carve.py` produces the still and rotating tile textures. The earlier flat tile generator is retained for reference. |
| `classic/index.html` | Previous standalone web game, frozen at commit 8582bd9. The earlier prototype remains at `backup/index.html`. |
| `src/ui/`, `src/template.html`, `src/styles.css` | Previous edition source, retained for reference. |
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

- **Game checks** (`.github/workflows/checks.yml`) runs on every pull request and every push to `main`. It runs the balance gate (`sim/check.js`, 400 games per party size, extended to 2,000 within two standard errors of either limit) and plays random games through the built page (`sim/ui-fuzz.js`). A red cross means a change broke balance or the interface.
- **Build and publish** (`.github/workflows/publish.yml`) runs when `src/`, `assets/` or `build.js` change on `main`. It rebuilds `Escape-the-Labyrinth.html` and commits it, so GitHub Pages always serves the latest game.

## News

Open **Menu → What’s new** for the four-map release article. **Menu → Previous news** keeps the earlier illustrated bulletin available, even after marking the latest issue as read.

## Expeditions

Choose Campaign or Daily maze from Home or the in-game menu. Starting another expedition replaces the active board. The collection and personal records stay in this browser. No account or server is required.

- The 32 chapters span Crete (I–VI), Wild Isles (VII–XI), Outer Sea (XII–XVI), Crown Sea (XVII–XX), Ember Coast (XXI–XXIV), Jade Isles (XXV–XXVIII) and Star Sea (XXIX–XXXII). Use the arrows beside the region name to browse. Clear each chapter with its fixed team to open the next. Normal games start with five explorers (Medic, Hacker, Adventurer, Treasure Hunter, Rogue). Clearing II, III, IV, VI, VIII, X, XII and XVI unlocks Mariner, Cursed, Engineer, Minotaur Hunter, Control Freak, Oracle, Courier and finally Over Achiever. Locked explorers show greyed out on the setup screen. Daily mazes always use the full roster.
- **New game → Skins & modifiers** lets you select each explorer’s outfit, a look shared by large and roaming Minotaurs, and one optional rule. Tap a portrait to preview locked looks. Finish all four stops on each new page to unlock its reward on this device. Sets earned in the earlier 20-chapter release stay unlocked. Campaign teams and Daily mazes keep their own rules. Replaying a single game retains its selections.
- **Crown Sea · XVII–XX** unlocks Glacier and Ice bridges. Forced crossings stay open.
- **Ember Coast · XXI–XXIV** unlocks Firebird and Repellent kit. Each explorer gets one free Repellent.
- **Jade Isles · XXV–XXVIII** unlocks Dryad and Bloom. The first seal on each pedestal heals each injured explorer still in the maze by 1 HP.
- **Star Sea · XXIX–XXXII** unlocks Starfall and Star map. All pedestals start revealed.
- The daily Standard challenge resets at midnight AEST and uses a shared date, a fixed party and seeded rolls. Reloading resumes the saved random sequence.
- Sound in the menu controls the adaptive score and effects. The system reduced motion setting skips automatic movement animations.
- Run `node sim/pedestals.js` for the A2 repeated-pair and final two-token regression.

Use **Menu → Update game** from Home or during play to reload the latest web build. The button checks the connection first and preserves the active save. A downloaded HTML file stays a standalone snapshot.

See the [Expert simulation results](sim/EXPERT.md) for the party-size playtest and reproduction commands.
