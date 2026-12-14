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
  [6, 1, 8],
  [10, 4, 7],
  [2, 6, 4],
  [8, 11, 1],
];
const chapterEffects = ['Golden thread', 'Rising tide', 'Trap sight', 'Firefall', 'Clockwork', 'Blood hunt'];
const chapterIcons = ['place', 'waves', 'sense', 'fire', 'hack', 'bull'];
const palette = ['#ffd289', '#64f9ef', '#e9b8ff', '#ffac65', '#fff1ac', '#ff9288'];

const profileKey = 'labyrinth-isles-profile-1';
let record = {
  best: [0, 0, 0, 0, 0, 0],
  games: 0,
  wins: 0,
  escaped: 0,
  searches: 0,
  daily: {},
  badges: [],
  fastest: 0,
};
try {
  Object.assign(
    record,
    JSON.parse(localStorage.getItem(profileKey) ?? localStorage.getItem('labyrinth-campaign-1')),
  );
} catch {}
const awards = [
  ['First light', 'Escape the maze', () => s.won],
  ['No one behind', 'Escape with everyone', () => s.clean],
  ['Untouched', 'Win without taking a hit', () => s.won && !s.stats.hits],
  ['Pathfinder', 'Reveal the entire board', () => s.tiles.every((t) => t.seen)],
  ['Daybreak', 'Win a daily maze', () => s.daily && s.won],
  ['Master of Crete', 'Clear all six chapters', () => record.best.every(Boolean)],
];
const unlockedCount = () => [0, 2, 4].filter((i) => record.best[i]).length;
const roster = () => roles.slice(0, 9 + unlockedCount());
const atlas = (id, slot = 'chapters') =>
  `<span aria-hidden="true" class="atlas ${slot}" style="background-position:${(id % 3) * 50}% ${Math.floor(id / 3) * 50}%"></span>`;
// AEST stays at UTC+10 even during daylight saving in Sydney.
const aestOffset = 10 * 60 * 60 * 1000;
const today = () => new Date(Date.now() + aestOffset).toISOString().slice(0, 10);
function configureRun(chapter, daily, seed) {
  E.tuning = { ...E.defaultTuning(), ...chapters[chapter]?.[4] };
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
    if (s.race?.elapsed != null) {
      const best = (record.times ??= {});
      s.personalBest = best[s.daily] == null || s.race.elapsed < best[s.daily];
      if (s.personalBest) best[s.daily] = s.race.elapsed;
    }
    const i = s.chapter;
    if (i != null) {
      if (!record.best[i]) {
        rewards.push(chapters[i][3]);
        if (i % 2 === 0) rewards.push(roles[9 + i / 2][0] + ' unlocked');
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
