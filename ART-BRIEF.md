# Escape the Labyrinth: art brief

Use this to commission replacement artwork, for example from ChatGPT image generation. Every image is a named slot in `assets/`. Replace a file with one of the **same name**, run `node build.js`, and the new art appears everywhere that slot is used. `.webp`, `.png` and `.jpg` all work. If you change the format, delete the old file so there is only one file per slot.

## Visual direction

- **Mood:** an ancient, half-buried stone labyrinth lit by torches. Warm sandstone corridors, dark mossy walls, aged brass and gold details.
- **Palette:** sandstone `#c9a46a`, dark moss stone `#1d241d`, brass `#e2b96b`, gate green `#8cc39f`, danger red `#de7f68`, braced-passage teal `#86cfd4`.
- **Camera:** the board is shown tilted about 34° in 3D. Tile art is painted **straight top-down**, with no perspective baked in. The game adds the tilt, the thickness and the shadows.
- **Physical game:** treat each tile as a printed square board tile. Seamless edges matter more than detail in the centre.

## Slots

| Slot (file name) | Size | Where it appears | Notes for the artist |
|---|---|---|---|
| `stone` | 512×512, square, no transparency | Wall area of every revealed tile | Top-down dark stone wall or rubble texture. Tiles must sit side by side without obvious seams. Keep it darker than `floor` so the corridors read clearly. |
| `floor` | 512×512, square, no transparency | Corridor paths painted onto tiles, card backs, character backs | Top-down sandstone flagstones. Bright and warm. It is cropped into strips, so avoid a single big centrepiece. |
| `hidden` | 512×512, square, no transparency | Back of an unexplored tile | The tile's reverse side: dark stone with a carved diamond or labyrinth seal. It should look like the back of a game tile. |
| `gate` | 300×300, transparent background | Icon on the exit tile, guide pages, win dialog | A stone archway or portcullis seen from above or at three-quarters, glowing green. It must read clearly at about 60 px. |
| `pedestal` | 300×300, transparent background | Icon on pedestal tiles, token diagrams | A gold pedestal or altar with a diamond socket, top-down. It must read clearly at about 60 px. |
| `trap` | 300×300, transparent background | Icon on sprung trap tiles, trap cards | A pressure plate or spike pit with a red warning tone. |
| `minotaur-token` | 256×256, square, round crop safe | Minotaur pawns on the board, Minotaur event cards | A Minotaur head in a circular token. Keep the important detail inside the centre circle. |
| `minotaur` | 1200×800, landscape | "The labyrinth wins" loss screen | A dramatic illustration of the Minotaur in the maze. This is the hero art. |
| `portraits` | 1050×1050, a **3×3 grid** of 350×350 cells | Player portraits, setup cards and standing pawns | One character per cell, in role order, left to right and top to bottom. Row 1: Control Freak, Medic, Hacker. Row 2: Adventurer, Engineer, Treasure Hunter. Row 3: Cursed, Over Achiever, Minotaur Hunter. Head and shoulders, centred, because pawns crop them to a circle. |

### Optional new slots

None of these exist yet. If you produce them, add a file with this name and I'll wire it in. It's a small CSS change for each.

| Slot | Size | Purpose |
|---|---|---|
| `rubble` | 512×512 | Top-down collapsed tile: a dark pit with fallen stones. It replaces the drawn-in-code pit. |
| `table` | 1600×1000 | A wooden or stone table surface behind the board. |
| `card-trap`, `card-item` | 500×700 | Card fronts for the trap and item decks, for the physical prototype. |

## Prompt starter

> Top-down seamless square game tile texture, ancient sandstone labyrinth floor of worn flagstones, warm torchlight, painterly board-game art style, no perspective, no text, even lighting, 512×512.

Swap the subject line for each slot and keep the rest. For the portraits, ask for "a 3×3 character sheet, each cell a centred head-and-shoulders portrait on a dark background, consistent painterly fantasy board-game style" and list the nine roles in order.

## Phone interface artwork

| Slot | Use |
|---|---|
| `sanctum` | Torchlit dungeon backdrop behind the map and interface |
| `entry` | Illustrated quick-start arrival at the labyrinth |
| `rubble` | Recessed broken-slate texture for collapsed tiles |
| `relic-back` | Card and character draw backs |
| `item-pick`, `item-torch`, `item-repellent`, `item-medpac`, `item-rotate`, `item-idol` | Square illustrated artifact plates for card fronts and the Field Guide. Keep each silhouette readable at 34 px. |

Unexplored tiles share the labyrinth wall texture.

The interface uses `glyphs.webp` for its engraved icons, `app-icon.png` for the browser and Home Screen mark, and `victory.webp` for the escape illustration.
