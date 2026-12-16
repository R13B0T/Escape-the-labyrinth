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
// Party and objectives: three status tiles, then a card per explorer.
function progress() {
  if (s.hold) return handoff();
  const rule = E.mode(),
    secured = E.secureCount();
  const goal = (pic, value, label, lit = false) =>
    `<div class="goal${lit ? ' lit' : ''}">${pic}<strong>${value}</strong><small>${label}</small></div>`;
  const gems = s.players.map((_, j) => `<i class="gem ${j < secured ? 'lit' : ''}"></i>`).join('');
  sheet(
    'The party',
    `<div class="goals">
      ${goal(`<span class="gems">${gems}</span>`, secured + ' / ' + s.players.length, 'Secured', secured === s.players.length)}
      ${goal(icon('escape', 24), E.at(s.gate), s.openTurn ? 'Gate open' : 'Gate sealed', !!s.openTurn)}
      ${goal(icon('hack', 24), 'Column ' + String.fromCharCode(65 + s.column), 'Turns next · tremors R' + rule.collapseFrom)}
    </div>
    <div class="crew">` +
      s.players
        .map((p, j) => {
          const where = p.escaped ? 'Escaped' : !E.inMaze(p) ? 'Lost' : (p.hp ? '' : 'Down · ') + E.at(p.pos);
          const state = p.escaped ? 'escaped' : !E.inMaze(p) ? 'lost' : !p.hp ? 'down' : '';
          return `<div class="crew-card ${state}${j === s.active ? ' current' : ''}" style="--owner:${ownerColour(j)}">
            <div class="bust"><img src="${roleArt(p.role)}" alt=""></div>
            <div class="crew-who"><strong>${esc(p.name)}</strong><small>${roles[p.role][0]}</small>
              <div class="crew-stats"><span class="life">${[0, 1, 2, 3, 4].map((n) => icon('heart', 13, n < p.hp ? 'currentColor' : 'none')).join('')}</span>
              <span class="pocket">${[0, 1].map((n) => `<i class="${n < E.available(j) ? 'held' : ''}"></i>`).join('')}</span></div></div>
            <span class="crew-where">${where}</span>
            <details><summary>Ability</summary><p>${roles[p.role][1]}</p></details>
          </div>`;
        })
        .join('') +
      '</div>' +
      row('How to play', 'guide()'),
  );
  $('.sheet').classList.add('party-sheet');
}
function remember(events) {
  const trap = events.find((e) => e.kind === 'Trap triggered');
  if (trap) s.trapResult = trapOutcome(trap, events);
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
      row('Music', 'toggleAudio(true)', musicOn ? 'On' : 'Off') +
      row('Sound effects', 'toggleAudio(false)', soundOn ? 'On' : 'Off') +
      row('How to play', 'guide()') +
      (tut ? '' : row('Tutorial', 'tutorialStart()', 'Play')) +
      (hosted && !installedApp() ? row('Add to Home Screen', 'installGuide()') : '') +
      row('What’s new', 'news()') +
      row('Collection', 'collection()') +
      row('Records', 'records()') +
      (web
        ? `<button class="row" id="refresh-game" onclick="updateGame(this)">Update game<span>Build ${buildId}</span></button>`
        : '') +
      (phoneScreen()
        ? row(icon('lock', 18) + 'Portrait lock', 'togglePortrait()', portraitLock ? 'On' : 'Off')
        : '') +
      row('Quick taps', "quick=!quick;preference('maze-quick',quick);menu()", quick ? 'On' : 'Off') +
      row(
        'Reduced motion',
        "fast=!fast;preference('maze-fast',fast);$('.game').classList.toggle('still',fast);menu()",
        fast ? 'On' : 'Off',
      ) +
      (s
        ? (s.daily
            ? ''
            : row('Play style', 's.solo=!s.solo;save();menu()', s.solo ? 'Solo' : 'Pass & play')) +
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
  else if (mode || (s?.control != null && $('.game.on'))) stopTarget();
  else if ($('.game.on')) menu();
  else show('home');
});
restore();
show('home');
openChallenge();
updateNews();
window.addEventListener('hashchange', openChallenge);
