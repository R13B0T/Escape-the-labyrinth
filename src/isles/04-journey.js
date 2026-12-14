// Chapter art, rule variations and rewards share the same index.
const chapters = [
  ['Forgotten Halls', 'Intro', 'Follow the thread to the gate.', 'Ariadne’s thread', {}],
  [
    'Flooded Depths',
    'Intro',
    'Flooded passages leave more dead ends.',
    'Tidal shell',
    { corridorDeck: { 5: 5, 3: 6, 7: 6, 15: 1, 1: 3 } },
  ],
  [
    'Cursed Catacombs',
    'Standard',
    'Traps are visible. No second chances on a hit while down.',
    'Oracle’s amethyst',
    { trapsHidden: false },
  ],
  ['Ember Vault', 'Standard', 'Tremors begin in round two.', 'Everlasting flame', { collapseFrom: 2 }],
  [
    'Shifting Temple',
    'Standard',
    'The maze turns up to six times per turn.',
    'Daedalus gear',
    { rotationCount: 'full' },
  ],
  [
    'Minotaur’s Domain',
    'Expert',
    'Escape the charging Minotaur before round eight ends.',
    'Crown of horns',
    {},
  ],
];
// Role IDs in draft order. Rewards enter the pool after their unlock chapter.
const chapterPools = [
  [3, 1, 5, 0, 7],
  [9, 4, 1, 3, 2],
  [6, 1, 8, 5, 0],
  [10, 4, 7, 9, 3],
  [2, 6, 4, 0, 10],
  [8, 11, 1, 7, 2, 3],
];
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
function today() {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}
function configureRun(chapter, daily, seed) {
  E.tuning = { ...E.defaultTuning(), ...chapters[chapter]?.[4] };
  E.rng = Math.random;
  if (!daily) return null;
  // A separate saved stream keeps daily dice deterministic after a reload.
  const stream = { value: seed ?? Number(daily.replaceAll('-', '')) };
  E.rng = () => (stream.value = (Math.imul(1664525, stream.value) + 1013904223) >>> 0) / 4294967296;
  return stream;
}
function finishRecord() {
  if (s.recorded || (!s.won && !s.lost)) return;
  s.recorded = true;
  const rewards = (s.rewards = []);
  record.games++;
  record.searches += s.stats.searches;
  record.escaped += E.escapeCount();
  if (s.won) {
    record.wins++;
    record.fastest = Math.min(record.fastest || Infinity, round());
    if (s.daily) record.daily[s.daily] = Math.max(record.daily[s.daily] || 0, s.stars);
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
