function handoff() {
  sheet(
    'Pass to ' + esc(E.player().name),
    `<p>${roles[E.player().role][0]} · Round ${round()}</p><button class="gold" id="ready" onclick="ready()">Begin turn</button>`,
  );
  $('.sheet .x').remove();
}
function ready() {
  if (!s.hold) return;
  s.hold = false;
  E.beginTurn();
  remember(s.events.splice(0));
  save();
  closeSheet();
  render();
}
function progress() {
  if (s.hold) return handoff();
  const rule = E.mode();
  sheet(
    'The party',
    `<p>${E.secureCount()} of ${s.players.length} secured · Gate ${s.openTurn ? 'open' : 'sealed'} at ${E.at(s.gate)}</p>
 <p>Column ${String.fromCharCode(65 + s.column)} turns next · Tremors from round ${rule.collapseFrom}</p>` +
      s.players
        .map(
          (p, j) =>
            `<h3 style="color:${colors[j]}">${esc(p.name)} · ${p.escaped ? 'Escaped' : E.inMaze(p) ? E.at(p.pos) : 'Lost'}</h3><p>${roles[p.role][0]} · ${p.hp} HP · ${E.available(j)} tokens</p><small>${roles[p.role][1]}</small>`,
        )
        .join('') +
      row('How to play', 'guide()'),
  );
}
function guide() {
  const description =
    s?.chapter === 2
      ? E.mode().description.replace('Traps are hidden', 'Traps are visible')
      : s?.chapter === 3
        ? E.mode().description.replace('after round 3', 'after round 2')
        : s
          ? E.mode().description
          : '';
  const current = s
    ? `<h3>${labelRun()} · ${E.mode().rounds} rounds</h3><p>${description} ${chapters[s.chapter]?.[2] || ''}</p>`
    : '';
  sheet(
    'How to play',
    `<p>Secure one pedestal per explorer. Place two different explorers’ tokens on each. Open the gate and spend 1 AP there to escape. Get at least one explorer out before the maze falls.</p>
 <p>Tap a glowing dot to move or an eye to reveal. The red thread shows this turn’s path. Tap your tile for actions. Tap a blocked neighbour to force a crossing.</p>
 <p>Search a corridor once. Open Pack to use items or recall tokens. Tap the round counter to check the party. The scroll holds the rolls.</p>${current}<h3>Action guide</h3>` +
      Object.values(actionGuide)
        .map(
          ([, name, cost, body]) => `<details><summary>${name} · ${cost}</summary><p>${body}</p></details>`,
        )
        .join(''),
  );
}
function remember(events) {
  const h = (s.rollHistory ??= []);
  for (const e of events) {
    const dice = e.dice?.map((d) => d.label + ' ' + d.value) ?? [];
    if (e.roll) dice.unshift((e.rollLabel || 'Roll') + ' ' + e.roll);
    h.push({ turn: e.turn, title: e.title, body: e.body, dice, rule: e.rule });
  }
  if (h.length > 250) h.splice(0, h.length - 250);
}
function historySheet() {
  const log = (s.rollHistory ?? [])
    .slice()
    .reverse()
    .map(
      (e) =>
        `<h3>${e.turn} · ${esc(e.title)}</h3><p>${esc(e.body)}</p><small>${esc((e.dice || []).join(' · '))}</small>${e.rule ? '<p>' + esc(e.rule) + '</p>' : ''}`,
    )
    .join('');
  sheet('Dice & movement', row('Turn log', 'journal()') + (log || '<p>Results will appear here.</p>'));
}
function journal() {
  sheet(
    'Turn log',
    s.log
      .slice()
      .reverse()
      .map((e) => `<p>${e.turn} · ${esc(e.message)}</p>`)
      .join(''),
  );
}
function exportRun() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' }));
  a.download = 'labyrinth-playtest.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
function menu() {
  const web = /^https?:$/.test(location.protocol);
  sheet(
    'Labyrinth',
    ($('.game.on')
      ? row('Resume', 'closeSheet()') +
        row('Home', "show('home')") +
        row('New game', 'setup()') +
        row('Campaign', "show('map')") +
        row('Daily maze', 'dailyMenu()') +
        row('Dice & movement', 'historySheet()')
      : '') +
      row('How to play', 'guide()') +
      row('Collection', 'collection()') +
      row('Records', 'records()') +
      (web
        ? `<button class="row" id="refresh-game" onclick="updateGame(this)">Update game<span>Build ${buildId}</span></button>`
        : '') +
      row(
        'Sound',
        'soundOn=!soundOn;preference(soundKey,soundOn);enableSound();menu()',
        soundOn ? 'On' : 'Off',
      ) +
      row('Quick taps', "quick=!quick;preference('maze-quick',quick);menu()", quick ? 'On' : 'Off') +
      row('Reduced motion', "fast=!fast;preference('maze-fast',fast);menu()", fast ? 'On' : 'Off') +
      (s
        ? row('Play style', 's.solo=!s.solo;save();menu()', s.solo ? 'Solo' : 'Pass & play') +
          row('Export playtest', 'exportRun()')
        : ''),
  );
}
async function updateGame(button) {
  const ctrl = new AbortController(),
    timer = setTimeout(() => ctrl.abort(), 20000);
  button.disabled = true;
  button.textContent = 'Checking for updates…';
  try {
    const url = new URL(location.href);
    url.hash = '';
    url.search = '?refresh=' + Date.now();
    const response = await fetch(url, { cache: 'no-store', signal: ctrl.signal, redirect: 'error' });
    if (!response.ok) throw Error();
    const html = await response.text();
    if (!html.includes('<meta name="labyrinth-build"') || !html.trimEnd().endsWith('</html>')) throw Error();
    if (!button.isConnected || !$('#overlay').classList.contains('on')) return;
    if (!save()) {
      button.textContent = 'Could not save · update cancelled';
      return;
    }
    location.replace(url.href);
  } catch {
    button.textContent = 'Offline · try again';
    button.disabled = false;
  } finally {
    clearTimeout(timer);
  }
}
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || busy || s?.hold) return;
  if ($('#overlay').classList.contains('on')) closeSheet();
  else if (mode) stopTarget();
  else if ($('.game.on')) menu();
  else show('home');
});
restore();
show('home');
