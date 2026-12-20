const key = 'labyrinth-isles-1',
  buildId = $('meta[name="labyrinth-build"]').content;
// Each character type keeps one name, set in Menu → Names or on the setup
// screen, and it follows that character into every new game.
const stockNames = [
  'Clio',
  'Iris',
  'Theo',
  'Nikos',
  'Damon',
  'Thalia',
  'Lyra',
  'Leander',
  'Ariadne',
  'Galen',
  'Selene',
  'Orion',
  'Myra',
];
const roleNameKey = 'maze-role-names';
let roleNames = {};
try {
  roleNames = JSON.parse(localStorage.getItem(roleNameKey)) || {};
} catch {}
const roleName = (role) =>
  (typeof roleNames[role] === 'string' && roleNames[role].trim()) || stockNames[role];
function nameRole(role, name) {
  name = String(name).trim().slice(0, 18);
  if (!name || name === stockNames[role]) delete roleNames[role];
  else roleNames[role] = name;
  try {
    localStorage.setItem(roleNameKey, JSON.stringify(roleNames));
  } catch {}
}
let draft,
  warning = false;
function preference(k, v) {
  try {
    localStorage.setItem(k, v ? 'on' : 'off');
  } catch {}
}
function save() {
  // The tutorial never touches the saved run.
  if (!s || s.tutorial) return true;
  stopRace();
  s.trail = trail;
  try {
    localStorage.setItem(key, JSON.stringify(s));
    return true;
  } catch {
    warning = true;
    return false;
  }
}
function restore() {
  try {
    fast =
      matchMedia('(prefers-reduced-motion: reduce)').matches || localStorage.getItem('maze-fast') === 'on';
    quick = localStorage.getItem('maze-quick') !== 'off';
    const data = JSON.parse(
      localStorage.getItem(key) ??
        localStorage.getItem('labyrinth-web-1') ??
        localStorage.getItem('labyrinth-pass-play-4'),
    );
    if (
      data?.version !== 4 ||
      data.tiles?.length !== 25 ||
      !E.modes[data.mode] ||
      data.players?.length < 2 ||
      data.players?.length > 4
    )
      return;
    s = E.set(data);
    Object.assign(s, loadout(s));
    s.stream = configureRun(s.chapter, s.daily, s.stream?.value, s.modifier);
    s.solo ??= true;
    trail = s.trail ?? [E.player().pos];
    if (s.introStep != null) {
      s.introStep = null;
      E.beginTurn();
    }
    if (s.hold && s.solo) {
      s.hold = false;
      E.beginTurn();
    }
    remember(s.events.splice(0));
    finishRecord();
    save();
  } catch {
    s = null;
  }
}
function labelRun() {
  return s.daily ? 'Daily maze' : s.chapter != null ? chapters[s.chapter][0] : s.mode;
}
const running = () => s && !s.lost && !s.won;
function show(where) {
  if (busy) return;
  if (tut && where !== 'game') return tutorialExit(false, false, where);
  closeSheet(false);
  document
    .querySelectorAll('section')
    .forEach((sec) => sec.classList.toggle('on', sec.classList.contains(where)));
  if (where !== 'game') syncMusic();
  if (where === 'home') {
    const canResume = running() || s?.trapResult;
    // First-time players start with the playable tutorial.
    const learner = !canResume && !tutorialSeen();
    $('.home .launch').innerHTML =
      `${canResume ? `<button id="resume" class="gold" onclick="show('game')">Continue</button><small>${labelRun()} · Round ${round()}</small>` : ''}
    ${learner ? `<button id="tutorial-start" class="gold" onclick="tutorialStart()">Play the tutorial</button>` : ''}
    <button id="new" class="${canResume || learner ? 'quiet' : 'gold'}" onclick="setup()">New game</button>
    <div class="routes"><button class="quiet" id="campaign" onclick="show('map')">${icon('compass')}Campaign</button><button class="quiet" onclick="dailyMenu()">${icon('mark')}Daily maze</button></div>`;
  }
  if (where === 'map') isle(nextChapter());
  if (where === 'game') {
    mode = '';
    inspect = false;
    render();
    if (s.daily && s.race && !s.race.started && running()) huntBriefing(true);
    if (!s.trapResult && !E.inMaze(E.player()) && running() && !s.hold) finishTurn();
  }
}
function nextChapter() {
  const n = record.best.findIndex((v) => !v);
  return n < 0 ? lastChapter : n;
}
const locked = (i) => i > 0 && !record.best[i - 1];
const stars = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
const sceneStyle = (i) =>
  i >= crownStart
    ? sceneStyle([9, 13, 6, 14, 11, 7, 13, 11, 6, 10, 8, 10, 12, 14, 15, 14][i - crownStart]) +
      ';background-color:' +
      palette[i] +
      '55;background-blend-mode:color'
    : i < 6
      ? `background-position:${(i % 2) * 100}% ${Math.floor(i / 2) * 50}%`
      : `--landscape:var(--horizons);--grid:200% 500%;background-position:${(i % 2) * 100}% ${Math.floor((i - 6) / 2) * 25}%`;
function isle(i) {
  drawRegion(regions.findIndex((r) => i >= r.start && i < r.start + r.stops.length));
  document.querySelectorAll('.pin').forEach((b) => {
    const j = Number(b.dataset.chapter);
    b.classList.toggle('sel', i === j);
    b.classList.toggle('won', !!record.best[j]);
    b.innerHTML = locked(j) ? icon('lock', 16) : roman[j];
    b.setAttribute('aria-label', chapters[j][0] + (locked(j) ? ' · locked' : ''));
  });
  const [title, difficulty, rule] = chapters[i];
  islandMap.querySelector('.page-reward')?.remove();
  if (i >= crownStart)
    islandMap.insertAdjacentHTML(
      'beforeend',
      `<div class="page-reward">${icon('gem', 16)} ${pageReward(i)}</div>`,
    );
  $('.map .launch').style.cssText = sceneStyle(i);
  $('.map .launch').innerHTML =
    `<div class="over">Chapter ${roman[i]} · ${difficulty} ${record.best[i] ? stars(record.best[i]) : ''}</div>
 <h2>${title}</h2><p>${locked(i) ? 'Clear ' + chapters[i - 1][0] + ' to unlock' : rule}</p>
 ${locked(i) ? `<button class="quiet" onclick="isle(nextChapter())">${icon('back')}Current chapter</button>` : `<button class="gold" id="sail" onclick="setup(${i})">${record.chapterTimes[i] != null ? 'Replay · Beat ' + formatTime(record.chapterTimes[i]) : record.best[i] ? 'Replay chapter' : 'Set sail'}</button>`}`;
}
function collection() {
  sheet(
    'Treasures',
    chapters
      .map(
        (c, i) =>
          `<div class="prize ${record.best[i] ? '' : 'locked'}">${i < 6 ? atlas(i + 3, 'treasures') : `<span class="atlas relic" style="--metal:${palette[i]}">${icon(chapterIcons[i], 29)}</span>`}<div>${i >= crownStart ? 'Chapter ' + roman[i] : record.best[i] ? c[3] : 'Chapter ' + roman[i]}<br><small>${c[0]} · ${stars(record.best[i])}</small></div></div>`,
      )
      .join('') +
      '<h3>Skins & modifiers</h3>' +
      regalia
        .map(
          ({ name, rule }, n) =>
            `<p>${rewardRegion(n).name} · ${name} + ${rule} · ${earnedSkin(n) == null ? 'Locked' : 'Unlocked'}</p>`,
        )
        .join('') +
      '<h3>Explorer unlocks</h3>' +
      `<p>Starters · ${starters.map((r) => roles[r][0]).join(', ')}</p>` +
      unlocks
        .map(
          ([c, r]) =>
            `<p>${roles[r][0]} · ${record.best[c] ? 'Unlocked' : 'Clear ' + roman[c] + ' ' + chapters[c][0]}</p>`,
        )
        .join('') +
      row('Records', 'records()'),
  );
}
function records() {
  sheet(
    'Records',
    `<p>${record.wins} wins · ${record.games} games · ${record.escaped} escaped</p><p>${record.searches} searches · ${Object.keys(record.daily).length} daily wins</p>${record.fastest ? '<p>Fastest win · Round ' + record.fastest + '</p>' : ''}` +
      awards
        .map(([title, goal]) => `<p>${record.badges.includes(title) ? '★' : '☆'} ${title} · ${goal}</p>`)
        .join('') +
      row('Treasures', 'collection()'),
  );
}
// Menu → Names: one name per character type, kept between games.
function namesSheet() {
  sheet(
    'Names',
    `<p>Each character keeps this name in every new game, campaign chapter and Daily maze. Leave a box empty for the default.</p>` +
      roles
        .map(
          ([title], id) =>
            `<label class="role-line name-line" style="--owner:${roleColours[id]}"><img alt="" src="${roleArt(id)}"><div><h3>${title}</h3><input id="role-name-${id}" aria-label="${title} name" maxlength="18" placeholder="${esc(stockNames[id])}" value="${esc(roleNames[id] || '')}" oninput="nameRole(${id},this.value)"></div></label>`,
        )
        .join('') +
      row('Back to menu', 'menu()'),
  );
}
function draftRoles(chapter) {
  return chapterTeams[chapter] ?? roster();
}
function fixedParty(ids) {
  return ids.map((role) => ({ role, name: roleName(role) }));
}
function setup(chapter = null) {
  if (chapter != null && (!chapters[chapter] || locked(chapter))) return;
  draft = {
    chapter,
    daily: null,
    skins: [],
    bullSkin: null,
    modifier: null,
    difficulty: chapters[chapter]?.[1] || 'Standard',
    // Pass & play is hidden for now: every new run is solo.
    solo: true,
    count: chapterTeams[chapter]?.length ?? (s?.players.length || 3),
    party: chapter == null ? fixedParty([1, 2, 3, 5]) : fixedParty(chapterTeams[chapter]),
  };
  drawSetup();
}
function drawSetup() {
  const { chapter, count, difficulty, party } = draft,
    c = chapters[chapter];
  const opts = (arr, val) => arr.map((x) => `<option ${x == val ? 'selected' : ''}>${x}</option>`).join('');
  if (c) return chapterSetup(chapter);
  const rules = difficulty === 'Expert' ? E.expertProfile(count) : E.modes[difficulty];
  sheet(
    'New game',
    `<div class="choices">
    <select id="difficulty" aria-label="Difficulty" onchange="draft.difficulty=this.value;drawSetup()">${opts(Object.keys(E.modes), difficulty)}</select>
 <select id="count" aria-label="Party size" onchange="draft.count=+this.value;drawSetup()">${[2, 3, 4].map((n) => `<option value="${n}" ${count === n ? 'selected' : ''}>${n} players</option>`).join('')}</select>
</div>
 <details><summary>${rules.rounds} rounds · Rules</summary><p>${rules.description}</p></details>
 <div class="seats">${party
   .slice(0, count)
   .map(
     (
       q,
       j,
     ) => `<div class="seat" style="--owner:${roleColours[q.role]}"><img src="${dressed(roleModels[q.role], draft.skins[q.role])}" alt=""><div><input aria-label="Explorer ${j + 1}" value="${esc(q.name)}" maxlength="18" oninput="draft.party[${j}].name=this.value;nameRole(draft.party[${j}].role,this.value)">
 <select aria-label="Role ${j + 1}" onchange="assign(${j},+this.value)">${draftRoles(chapter)
   .map((r) => `<option value="${r}" ${q.role === r ? 'selected' : ''}>${roles[r][0]}</option>`)
   .join('')}${unlocks
   .filter(([, r]) => !roleOpen(r))
   .map(([c, r]) => `<option disabled>${roles[r][0]} · clear ${roman[c]}</option>`)
   .join('')}</select></div></div>`,
   )
   .join('')}</div>
 <div class="choices"><button class="quiet" id="draw-remaining" onclick="randomise()">${icon('hack', 18)} Shuffle</button><button class="quiet" onclick="roleInfo()">Abilities</button></div>
 <button class="quiet wardrobe-open" id="outfit" onclick="wardrobe()">${icon('shield', 18)} Skins & modifiers <small>${regalia[draft.modifier]?.rule || regalia.filter((_, n) => earnedSkin(n) != null).length + ' / 4 sets'}</small></button>
 <button class="gold" id="start-game" onclick="confirmStart()">Enter the maze</button>`,
  );
  $('.sheet').classList.add('setup');
}
function assign(i, role) {
  if (draft.chapter != null || draft.daily) return;
  if (!draftRoles(draft.chapter).includes(role)) return;
  const other = draft.party.find((q) => q.role === role);
  if (other) other.role = draft.party[i].role;
  draft.party[i].role = role;
  for (const q of draft.party) q.name = roleName(q.role);
  drawSetup();
}
function randomise() {
  if (draft.chapter != null || draft.daily) return;
  const remaining = [...draftRoles(draft.chapter)];
  for (const q of draft.party) {
    q.role = remaining.splice(Math.floor(Math.random() * remaining.length), 1)[0];
    q.name = roleName(q.role);
  }
  drawSetup();
}
function roleInfo() {
  sheet(
    'Abilities',
    row('Back to party', 'drawSetup()') +
      draftRoles(draft.chapter)
        .map(
          (id) =>
            `<div class="role-line"><img alt="" src="${roleArt(id)}"><div><h3>${roles[id][0]}</h3><p>${roles[id][1]}</p></div></div>`,
        )
        .join(''),
  );
}
function confirmStart() {
  if (!running()) return startRun();
  sheet(
    'Replace this run?',
    `<p>${labelRun()} · Round ${round()}. Your collection and chapter progress stay saved.</p>` +
      row('Replace and start', 'startRun()') +
      row('Keep playing', "show('game')"),
  );
}
function startRun() {
  const { chapter, daily } = draft;
  // A replacement confirmation can stay open across midnight.
  if (draft.currentDaily && daily !== today()) return dailyMenu();
  if (chapter != null && locked(chapter)) return;
  // Enforce the team at the game boundary, including replays of older saves.
  const party = daily
    ? fixedParty(dailyTeam(daily))
    : chapter != null
      ? fixedParty(chapterTeams[chapter])
      : draft.party.slice(0, draft.count);
  const difficulty = daily ? 'Standard' : (chapters[chapter]?.[1] ?? draft.difficulty);
  const solo = daily ? true : draft.solo;
  const kit = loadout(draft);
  const stream = configureRun(chapter, daily, undefined, kit.modifier);
  faces.clear();
  s = E.start(
    difficulty,
    party.map(({ role, name }) => ({ role, name: name.trim() || roleName(role) })),
  );
  Object.assign(s, { chapter, daily, solo, stream, ...kit });
  if (chapter === 0) {
    s.threadTile = s.tiles.findIndex((t) => t.kind === 'pedestal');
    s.tiles[s.threadTile].seen = true;
  }
  if (daily || chapter != null) {
    s.race = {
      started: null,
      elapsed: null,
      target: daily ? (draft.target ?? null) : (record.chapterTimes[chapter] ?? null),
    };
  }
  trail = [E.player().pos];
  save();
  show('game');
  if (!daily) huntBriefing(true);
}
function routePrize(n) {
  const set = regalia[n];
  if (!set) return '';
  return `<div class="route-prize"><img alt="" src="${dressed(5, n)}">
    <div><strong>${set.name} unlocked</strong><small>Explorer & Minotaur skins</small>
    <small>${set.rule} · New game</small></div>
    <img alt="" src="${dressed(4, n)}"></div>`;
}
function result() {
  const i = s.chapter,
    advance = s.won && i != null && i < lastChapter;
  sheet(
    s.won
      ? i == null
        ? 'Escaped!'
        : i === lastChapter
          ? 'The Isles freed'
          : i >= crownStart && (i + 1) % 4 === 0
            ? rewardRegion(pageFor(i)).name + ' cleared'
            : 'Chapter cleared'
      : 'The labyrinth falls',
    `${i != null ? '<div class="banner" style="' + sceneStyle(i) + '"></div>' : ''}<p>${labelRun()} · ${s.won ? stars(s.stars) : 'Round ' + round()}</p>
 ${raceResult()}
 <p>${s.won ? E.escapeCount() + ' of ' + s.players.length + ' escaped' : esc(s.lost.reason)}</p>
 ${routePrize(s.unlockedSet)}
 ${(s.rewards || []).map((r) => '<p>★ ' + esc(r) + '</p>').join('')}` +
      (advance ? row('Next chapter', 'setup(' + (i + 1) + ')', chapters[i + 1][0]) : '') +
      (i != null ? row('The Isles', "show('map')") : '') +
      row(
        i != null ? 'Replay chapter' : 'Play again',
        'replay()',
        i != null && record.chapterTimes[i] != null ? 'Best · ' + chapterTime(record.chapterTimes[i]) : '',
      ) +
      row('Review board', 'closeSheet()') +
      row('Home', "show('home')"),
  );
}
function replay() {
  if (s.daily) return newDaily(s.daily, s.race?.target);
  draft = { ...s, difficulty: s.mode, count: s.players.length, party: s.players };
  startRun();
}
