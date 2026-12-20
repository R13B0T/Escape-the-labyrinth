function teamStrip(ids, skin) {
  return `<div class="fixed-team">${ids.map((id) => `<div style="--owner:${roleColours[id]}"><img alt="" src="${dressed(roleModels[id], skin)}"><span>${roles[id][0]}</span></div>`).join('')}</div>`;
}
function ruleLine(i) {
  return `<div class="rule-line" style="--accent:${palette[i]}">${icon(chapterIcons[i], 26)}<div><strong>${chapterEffects[i]}</strong><span>${chapters[i][2]}</span></div></div>`;
}
function chapterSetup(i) {
  const [title, difficulty] = chapters[i];
  sheet(
    title,
    `<div class="banner" style="${sceneStyle(i)}"><small>Chapter ${roman[i]} · ${difficulty} · ${E.modes[difficulty].rounds} rounds</small></div>
 ${ruleLine(i)}
 <div class="roster-title"><span class="over">${icon('lock', 15)} Chapter team</span><button class="quiet" onclick="roleInfo()">Abilities</button></div>
 ${teamStrip(chapterTeams[i], pageFor(i))}
 <div class="chapter-reward"><span>${icon('gem', 17)} ${pageReward(i)}</span></div>
 <p class="chapter-clock">${record.chapterTimes[i] != null ? 'Best · ' + chapterTime(record.chapterTimes[i]) + ' · ' : ''}Timer starts on your first action and keeps running if you leave.</p>
 <button class="gold" id="start-game" onclick="confirmStart()">Enter chapter</button>`,
  );
  $('.sheet').classList.add('chapter-setup');
}
function chapterStatus() {
  const i = s.chapter;
  const marker =
    [
      s.threadTile != null && !s.tiles[s.threadTile].collapsed
        ? 'Pedestal ' + E.at(s.threadTile)
        : 'Golden thread',
      'Tide · row ' + (E.tideRow() + 1),
      'Trap sight',
      s.forecast ? 'Tremor · ' + E.at(s.forecast.tile) : 'Tremors R2',
      'Column ' + String.fromCharCode(65 + s.column) + ' · 1–6',
      s.openTurn ? 'Enraged' : board.querySelector('.charge-risk') ? 'Charge risk' : 'Blood hunt',
      'Spring +1 HP',
      'Sun +1 AP',
      s.noise ? 'Noise · ' + E.at(s.noise.pos) : 'Echo search',
      'Ice · row ' + (E.tideRow() + 1),
      'Thorns −1 AP',
      'Forge · 1–6',
      s.noise ? 'Noise · ' + E.at(s.noise.pos) : 'Beam · ' + String.fromCharCode(65 + ((E.round() - 1) % 5)),
      s.forecast
        ? E.at(s.forecast.tile) + (E.round() >= 5 || s.openTurn ? ' + 1' : ' · tremor')
        : 'Tremors R2',
      'Pair +1 AP',
      E.round() % 2 === 0 ? 'Eclipse −1 AP' : 'Eclipse next',
      'Ice · row ' + (E.tideRow() + 1),
      s.forecast ? 'Tremor · ' + E.at(s.forecast.tile) : 'Repellent kit',
      'Bloom +1 HP',
      'Star map',
    ][i] ??
    (s.forecast
      ? 'Tremor · ' + E.at(s.forecast.tile)
      : E.tuning.tide
        ? 'Tide · row ' + (E.tideRow() + 1)
        : chapterEffects[i]);
  return `<span class="effect-label">${icon(chapterIcons[i], 16)}${marker}</span>`;
}
function drawChapter(i) {
  function mark(tile, style, html = '') {
    if (tile == null || s.tiles[tile].collapsed) return;
    el('deco chapter-mark ' + style, tile, html);
  }
  if (
    i === 0 &&
    s.threadTile != null &&
    !s.tiles[s.threadTile].collapsed &&
    s.tiles[s.threadTile].tokens.length < 2
  ) {
    mark(s.threadTile, 'beacon');
    const dest = s.threadTile;
    const start = E.player().pos;
    if (start !== dest) {
      const x = cx(start) + 38,
        y = cy(start) + 38;
      // A fine dotted thread is a bearing, separate from the solid movement trail.
      board.insertAdjacentHTML(
        'beforeend',
        `<svg class="golden" viewBox="0 0 380 380"><path d="M${x} ${y} Q${x} ${cy(dest) + 38} ${cx(dest) + 38} ${cy(dest) + 38}" fill="none" stroke="#ffdf6e" stroke-width="2.2" stroke-dasharray="2 6" stroke-linecap="round"/></svg>`,
      );
    }
  }
  if (E.tuning.tide) for (let x = 0; x < 5; x++) mark(E.tideRow() * 5 + x, 'flood', icon('waves', 17));
  if (E.tuning.forecast && s.forecast) mark(s.forecast.tile, 'firefall', icon('fire', 22));
  if (E.tuning.rotationCount === 'full' && !E.tuning.field)
    for (let y = 0; y < 5; y++) mark(s.column + 5 * y, 'turn-column');
  if (E.tuning.field) {
    for (const tile of E.cells.filter(E.fieldAt)) {
      const active = E.tuning.field === 'eclipse' && E.round() % 2 === 0;
      mark(tile, 'field ' + E.tuning.field + (active ? ' totality' : ''), icon(chapterIcons[i], 16));
    }
  }
  if (E.tuning.echo) {
    const here = E.player().pos;
    if (options[here].some((a) => a.type === 'search' && !a.disabled)) {
      for (const tile of E.adjacent[here])
        if (tile >= 0 && !s.tiles[tile].seen) mark(tile, 'field echo', icon('sense', 17));
    }
  }
  if (E.tuning.noise && s.noise) mark(s.noise.pos, 'field sound-ring', icon('waves', 18));
  if (i === 5 || E.tuning.field === 'moon') {
    const risk = new Set(s.monsters.flatMap((m) => E.chargeTargets(m).flatMap((t) => t.path)));
    for (const tile of risk) mark(tile, 'charge-risk');
  }
}
