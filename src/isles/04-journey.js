// Name, difficulty, signature rule, reward and engine modifiers.
const chapters = [
  [
    'Forgotten Halls',
    'Intro',
    'A golden thread marks a pedestal revealed from the start.',
    'Ariadne’s thread',
    {},
  ],
  [
    'Flooded Depths',
    'Intro',
    'The tide moves up one row each round. Start in water and lose 1 AP, down to a minimum of 1.',
    'Tidal shell',
    { corridorDeck: { 5: 5, 3: 6, 7: 6, 15: 1, 1: 3 }, tide: true },
  ],
  [
    'Cursed Catacombs',
    'Standard',
    'All six traps are marked, even on hidden tiles. They still trigger on entry.',
    'Oracle’s amethyst',
    { trapsHidden: false },
  ],
  [
    'Ember Vault',
    'Standard',
    'From round 2, the burning tile takes a tremor at the end of the round.',
    'Everlasting flame',
    { collapseFrom: 2, forecast: true },
  ],
  [
    'Shifting Temple',
    'Standard',
    'The gold column rolls for 1–6 rotations after every turn.',
    'Daedalus gear',
    { rotationCount: 'full' },
  ],
  [
    'Minotaur’s Domain',
    'Expert',
    'Red paths show possible charges. Both hunters move twice per hunt once the gate opens.',
    'Crown of horns',
    { packEnrage: true },
  ],
];
const chapterTeams = [
  [3, 1, 5],
  [9, 4, 0],
  [6, 12, 8],
  [10, 4, 7],
  [2, 6, 4],
  [8, 11, 1],
];
const chapterEffects = ['Golden thread', 'Rising tide', 'Trap sight', 'Firefall', 'Clockwork', 'Blood hunt'];
const chapterIcons = ['place', 'waves', 'sense', 'fire', 'hack', 'bull'];
const palette = ['#ffd289', '#64f9ef', '#e9b8ff', '#ffac65', '#fff1ac', '#ff9288'];

// Beyond Crete, each entry also defines its locked team and visual identity.
const voyages = [
  [
    'Olive Springs',
    'Standard',
    'Start on a spring to heal 1 HP. Two Minotaurs guard the grove.',
    'Olive wreath',
    { field: 'spring', secondHunter: true },
    [9, 3, 2],
    'Healing springs',
    'heal',
    '#82ffdb',
  ],
  [
    'Sun Court',
    'Standard',
    'Start in the sunlit column for +1 AP. It shifts east each round. The maze rolls 1–6 rotations.',
    'Winged sundial',
    { field: 'sun', rotationCount: 'full', secondHunter: true },
    [0, 6, 1],
    'Sunbeam',
    'sun',
    '#ffe28b',
  ],
  [
    'Echo Caverns',
    'Standard',
    'Search to reveal all adjacent tiles. Hunters follow noise when no explorer is in range.',
    'Echo crystal',
    { echo: true, noise: true, secondHunter: true },
    [5, 8, 4],
    'Crystal echo',
    'sense',
    '#e2aaff',
  ],
  [
    'Frost Keep',
    'Standard',
    'Force a crossing from ice for 2 AP. The frozen row moves north each round. Tremors start in round 2.',
    'Shard of winter',
    { field: 'ice', secondHunter: true, collapseFrom: 2 },
    [3, 10, 0],
    'Thin ice',
    'frost',
    '#a2e2ff',
  ],
  [
    'Briar Maze',
    'Standard',
    'Start among thorns and lose 1 AP. All traps are visible, even on hidden tiles.',
    'Jade horn',
    { field: 'briar', trapsHidden: false, secondHunter: true, collapseFrom: 2 },
    [12, 7, 9],
    'Thorns',
    'vine',
    '#acff90',
  ],
  [
    'Bronze Forge',
    'Expert',
    'Securing a pedestal opens permanent passages to its neighbours. The maze rolls 1–6 rotations.',
    'Bronze anvil',
    { forge: true, rotationCount: 'full' },
    [4, 5, 11],
    'Molten paths',
    'hack',
    '#ffbf72',
  ],
  [
    'Storm Watch',
    'Expert',
    'A beam exposes traps in one column each round. Hunters follow noise if they lose sight of you.',
    'Storm lantern',
    { field: 'beam', noise: true },
    [10, 8, 12],
    'Beacon sweep',
    'bolt',
    '#b4c7ff',
  ],
  [
    'Ashen Peak',
    'Expert',
    'The first tremor is marked. A second hits without warning from round 5 or once the gate opens.',
    'Heart of ash',
    { forecast: true, lateCollapse: true },
    [4, 9, 1],
    'Aftershock',
    'fire',
    '#ff8763',
  ],
  [
    'Moon Strait',
    'Expert',
    'Start on a teammate’s tile for +1 AP. Red paths warn of charges. Both hunters rage when the gate opens.',
    'Silver crescent',
    { field: 'moon', packEnrage: true },
    [0, 8, 2],
    'Moon bond',
    'moon',
    '#ccd5ff',
  ],
  [
    'Last Eclipse',
    'Expert',
    'Even rounds cost 1 AP outside the cross. Expect 1–6 rotations and double hunts once the gate opens.',
    'Eclipse crown',
    { field: 'eclipse', packEnrage: true, rotationCount: 'full' },
    [7, 4, 8],
    'Eclipse',
    'sun',
    '#ffbf5b',
  ],
  [
    'Shatter Strait',
    'Expert',
    'Forced crossings stay open. Force from the moving ice for 2 AP.',
    'Glacier seal',
    { field: 'ice', permanentForce: true },
    [9, 2, 12],
    'Ice bridges',
    'frost',
    '#89edff',
  ],
  [
    'Pyre of Icarus',
    'Expert',
    'Start with a free Repellent each. Marked tremors begin in round 2.',
    'Firebird plume',
    { supplied: true, forecast: true, collapseFrom: 2 },
    [11, 3, 8],
    'Repellent kit',
    'fire',
    '#ff9759',
  ],
  [
    'Sacred Grove',
    'Expert',
    'Each pedestal’s first seal heals all explorers by 1 HP. Thorns drain 1 AP.',
    'Dryad branch',
    { bloom: true, field: 'briar' },
    [1, 0, 7],
    'Bloom',
    'vine',
    '#b3ff8c',
  ],
  [
    'Vault of Stars',
    'Expert',
    'All pedestals start revealed. Expect 1–6 rotations and double hunts after the gate opens.',
    'Starfall diadem',
    { starMap: true, rotationCount: 'full', packEnrage: true },
    [10, 6, 5],
    'Star map',
    'moon',
    '#e2acff',
  ],
  // Ember Coast
  [
    'Ash Harbour',
    'Expert',
    'Start with a free Repellent. Searches reveal adjacent tiles and attract hunters.',
    'Ember compass',
    { supplied: true, echo: true, noise: true },
    [5, 9, 8],
    'Echo search',
    'fire',
    '#ffb46c',
  ],
  [
    'Sun Kiln',
    'Expert',
    'Start in the sunbeam for +1 AP. Sealing a pedestal opens the surrounding passages.',
    'Sun hammer',
    { field: 'sun', forge: true },
    [2, 4, 11],
    'Sun +1 AP',
    'sun',
    '#ffd774',
  ],
  [
    'Smoke Pass',
    'Expert',
    'The beam exposes traps in one column. Marked tremors start in round 2.',
    'Smoke mirror',
    { field: 'beam', forecast: true, collapseFrom: 2 },
    [10, 3, 1],
    'Trap beam',
    'bolt',
    '#ffa886',
  ],
  [
    'Firebird Roost',
    'Expert',
    'Start with free Repellent. Hunters follow noise and move twice once the gate opens.',
    'Firebird crest',
    { supplied: true, noise: true, packEnrage: true },
    [8, 0, 4],
    'Blood hunt',
    'fire',
    '#ff804b',
  ],
  // Jade Isles
  [
    'Fern Hollow',
    'Expert',
    'Springs heal 1 HP. Searching reveals adjacent tiles. Hunters follow noise.',
    'Fern scroll',
    { field: 'spring', echo: true, noise: true },
    [5, 1, 6],
    'Spring +1 HP',
    'heal',
    '#79e7ac',
  ],
  [
    'Rootbound',
    'Expert',
    'Thorns drain 1 AP. Forced crossings become permanent passages.',
    'Root key',
    { field: 'briar', permanentForce: true },
    [9, 7, 3],
    'Thorns −1 AP',
    'vine',
    '#bce883',
  ],
  [
    'Orchid Falls',
    'Expert',
    'The first seal on each pedestal heals everyone by 1 HP. The tide drains 1 AP.',
    'Orchid pearl',
    { bloom: true, tide: true },
    [1, 11, 2],
    'Tide',
    'waves',
    '#72eacd',
  ],
  [
    'Jade Citadel',
    'Expert',
    'Each first seal heals 1 HP and opens nearby passages. Expect 1–6 rotations per turn.',
    'Jade crown',
    { bloom: true, forge: true, rotationCount: 'full' },
    [0, 4, 5],
    'Bloom · 1–6',
    'vine',
    '#99f799',
  ],
  // Star Sea
  [
    'North Star',
    'Expert',
    'Pedestals and traps are marked from the start. Hunters follow noise.',
    'Pole star',
    { starMap: true, trapsHidden: false, noise: true },
    [6, 3, 11],
    'Star map',
    'sense',
    '#c2cfff',
  ],
  [
    'Twin Moons',
    'Expert',
    'Start together for +1 AP. Forced crossings stay open. Hunters follow noise.',
    'Twin rings',
    { field: 'moon', permanentForce: true, noise: true },
    [7, 2, 10],
    'Pair +1 AP',
    'moon',
    '#c2b2ff',
  ],
  [
    'Dark Meridian',
    'Expert',
    'On even rounds the cross shields you from losing 1 AP. Searches reveal adjacent tiles.',
    'Midnight dial',
    { field: 'eclipse', echo: true },
    [5, 10, 1],
    'Eclipse',
    'sun',
    '#efbafa',
  ],
  [
    'Starfall Gate',
    'Expert',
    'All pedestals start revealed. Tremors begin in round 2. All hunters rage when the gate opens.',
    'Starfall crown',
    { starMap: true, forecast: true, collapseFrom: 2, packEnrage: true, noise: true },
    [8, 6, 11],
    'Starfall',
    'moon',
    '#db9bff',
  ],
];
for (const [title, difficulty, rule, relic, settings, team, effect, symbol, colour] of voyages) {
  chapters.push([title, difficulty, rule, relic, settings]);
  chapterTeams.push(team);
  chapterEffects.push(effect);
  chapterIcons.push(symbol);
  palette.push(colour);
}
const lastChapter = chapters.length - 1;
const profileKey = 'labyrinth-isles-profile-1';
let record = {
  best: [],
  games: 0,
  wins: 0,
  escaped: 0,
  searches: 0,
  daily: {},
  chapterTimes: {},
  badges: [],
  fastest: 0,
};
try {
  Object.assign(
    record,
    JSON.parse(localStorage.getItem(profileKey) ?? localStorage.getItem('labyrinth-campaign-1')),
  );
} catch {}
// The original twenty-chapter release awarded a set per Crown Sea stop.
// Keep those unlocks, without granting stars for new levels.
if (record.best?.length === 20 && !record.legacySets)
  record.legacySets = record.best.slice(16, 20).map(Boolean);
record.best = chapters.map((_, i) => record.best?.[i] || 0);
const awards = [
  ['First light', 'Escape the maze', () => s.won],
  ['No one behind', 'Escape with everyone', () => s.clean],
  ['Untouched', 'Win without taking a hit', () => s.won && !s.stats.hits],
  ['Pathfinder', 'Reveal the entire board', () => s.tiles.every((t) => t.seen)],
  ['Daybreak', 'Win a daily maze', () => s.daily && s.won],
  ['Master of Crete', 'Clear the first six chapters', () => record.best.slice(0, 6).every(Boolean)],
  ['Beyond the Storm', 'Clear the first 16 chapters', () => record.best.slice(0, 16).every(Boolean)],
  ['Crown of the sea', 'Clear the first 20 chapters', () => record.best.slice(0, 20).every(Boolean)],
  ['Keeper of the flame', 'Clear Ember Coast', () => pageClears(1) === 4],
  ['Guardian of the grove', 'Clear Jade Isles', () => pageClears(2) === 4],
  ['Beyond the horizon', 'Clear all 32 chapters', () => record.best.every(Boolean)],
];
// Five explorers start unlocked for normal games: Medic, Hacker, Adventurer,
// Treasure Hunter and Rogue. Each other explorer joins the roster the first time
// you clear an isle they crew, as [chapter, role]. Daily mazes use everyone.
const starters = [1, 2, 3, 5, 12];
const unlocks = [
  [1, 9],
  [2, 6],
  [3, 4],
  [5, 8],
  [7, 0],
  [9, 10],
  [11, 11],
  [15, 7],
];
const unlockAt = (role) => unlocks.find(([, r]) => r === role)?.[0];
const roleOpen = (role) => starters.includes(role) || !!record.best[unlockAt(role)];
const roster = () => roles.map((_, r) => r).filter(roleOpen);
const atlas = (id, slot = 'chapters') =>
  `<span aria-hidden="true" class="atlas ${slot}" style="background-position:${(id % 3) * 50}% ${Math.floor(id / 3) * 50}%"></span>`;
// AEST stays at UTC+10 even during daylight saving in Sydney.
const aestOffset = 10 * 60 * 60 * 1000;
const today = () => new Date(Date.now() + aestOffset).toISOString().slice(0, 10);
function configureRun(chapter, daily, seed, modifier) {
  const custom = !daily && chapter == null ? regalia[earnedSkin(modifier)] : null;
  E.tuning = { ...E.defaultTuning(), ...chapters[chapter]?.[4], ...custom?.tuning };
  E.rng = Math.random;
  if (!daily) return null;
  // Seed E.start before it shuffles the tiles and assigns starting positions
  // in party order. Only resumed runs continue from a saved stream.
  const stream = { value: seed ?? Number(daily.replaceAll('-', '')) };
  E.rng = () => (stream.value = (Math.imul(1664525, stream.value) + 1013904223) >>> 0) / 4294967296;
  return stream;
}
function finishRecord() {
  if (s.recorded || (!s.won && !s.lost)) return;
  stopRace();
  s.recorded = true;
  const rewards = (s.rewards = []);
  record.games++;
  record.searches += s.stats.searches;
  record.escaped += E.escapeCount();
  if (s.won) {
    record.wins++;
    record.fastest = Math.min(record.fastest || Infinity, round());
    if (s.daily) record.daily[s.daily] = Math.max(record.daily[s.daily] || 0, s.stars);
    if (s.race?.elapsed != null && (s.daily || s.chapter != null)) {
      const best = s.daily ? (record.times ??= {}) : record.chapterTimes;
      const id = s.daily ?? s.chapter;
      s.personalBest = best[id] == null || s.race.elapsed < best[id];
      if (s.personalBest) best[id] = s.race.elapsed;
    }
    const i = s.chapter;
    if (i != null) {
      if (!record.best[i]) {
        if (i < crownStart) rewards.push(chapters[i][3]);
        const page = pageFor(i);
        if (page >= 0 && pageClears(page) === 3) {
          const set = regalia[page];
          if (earnedSkin(page) == null) s.unlockedSet = page;
          else rewards.push(set.name + ' set already owned');
        }
        for (const [c, r] of unlocks) if (c === i) rewards.push(roles[r][0] + ' unlocked');
      }
      record.best[i] = Math.max(record.best[i], s.stars);
    }
  }
  for (const [name, , earned] of awards)
    if (!record.badges.includes(name) && earned()) {
      record.badges.push(name);
      rewards.push(name);
    }
  try {
    localStorage.setItem(profileKey, JSON.stringify(record));
  } catch {
    rewards.push('Storage unavailable · rewards last this session');
  }
}
