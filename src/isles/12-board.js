let options, known;
function render() {
  syncMusic();
  clearTimeout(toastTimer);
  board.replaceChildren();
  board.classList.remove('ringing');
  packClose();
  board.inert = !!s.trapResult;
  const p = E.actor(),
    id = s.control ?? s.active,
    guiding = s.control != null,
    over = s.lost || s.won;
  const chapter = s.chapter;
  $('.game').classList.toggle('journey', chapter != null);
  $('.game').dataset.isle = chapter ?? '';
  $('.game').classList.toggle('still', fast);
  $('.game').classList.toggle('unsealed', !!s.openTurn);
  $('.vista').style.cssText = chapter == null ? '' : sceneStyle(chapter);
  if (chapter != null) {
    const filters = [
      'sepia(.56)',
      'saturate(1.6)',
      'hue-rotate(90deg)',
      'sepia(.7) hue-rotate(-35deg)',
      'sepia(.4) brightness(1.2)',
      'hue-rotate(153deg)',
    ];
    $('.game').style.setProperty('--chapter', palette[chapter]);
    $('.game').style.setProperty('--tint', filters[chapter] ?? 'none');
  }
  if (s.pendingTurn) mode = '';
  const direction = E.adjacent;
  options = E.cells.map((i) => (s.trapResult ? [] : E.options(i)));
  known = options.flat();
  for (let [i, t] of s.tiles.entries()) {
    if (t.collapsed) continue;
    let a = el(t.seen ? 'tile' : 'tile shrouded', i);
    a.id = 'tile' + i;
    a.append(stone(i, t.mask, !t.seen));
    if (t.seen && t.kind === 'pedestal') {
      el('deco landmark pedestal', i, shrine(t.tokens.length === 2)).id = 'deco' + i;
      el(
        'deco sockets',
        i,
        '<div>' +
          [0, 1]
            .map((j) =>
              // Colour alone is not enough with 13 roles, so each token carries its owner's face.
              t.tokens[j] == null
                ? '<i class="token"></i>'
                : `<i class="token owned" style="--owner:${ownerColour(t.tokens[j])}" title="${esc(s.players[t.tokens[j]].name)}"><img alt="" src="${playArt(s.players[t.tokens[j]].role)}"></i>`,
            )
            .join('') +
          '</div>',
      );
    }
    if (t.seen && t.kind === 'gate') el('deco landmark portal', i, gate()).id = 'deco' + i;
    if (t.searched) el('searched', i, icon('search', 13));
    if (E.shored(i)) a.classList.add('guarded');
    direction[i].forEach((to, d) => {
      if (to < 0) return;
      const link = E.edge(i, to);
      if (d === 2 && t.seen && s.tiles[to].seen && !s.links[link] && !E.blocked(i, to)) {
        const lintel = el('threshold', i);
        lintel.dataset.edge = i + ' ' + to;
      }
      if (s.links[link] || s.contributions[link] != null)
        el('bridge ' + (s.links[link] ? '' : 'partial'), i, '<i></i>').style.rotate = d * 90 + 'deg';
    });
    const trap = E.trapVisible(i);
    if (trap) el('deco trap-mark', i, trapEmblem()).id = 'deco' + i;
    let opts = options[i].filter((a) => !a.disabled),
      target = mode
        ? opts.some((a) => a.type === mode)
        : opts.some((a) => ['move', 'reveal'].includes(a.type));
    let occupied = s.players.some((q) => E.inMaze(q) && q.pos == i) || s.monsters.some((m) => m.pos == i);
    if (target && !busy) {
      let label = mode
        ? icon(
            ['disarm', 'disable-item'].includes(mode)
              ? 'key'
              : mode == 'hack'
                ? 'hack'
                : mode == 'heal'
                  ? 'heal'
                  : 'gem',
            15,
          )
        : t.seen
          ? ''
          : icon('sense', 15);
      el(
        'cue' +
          (trap || (t.seen && t.kind !== 'floor') ? ' altarMove' : '') +
          (occupied ? ' occupied' : '') +
          (trap || occupied || (t.seen && t.kind != 'floor') ? ' lift' : '') +
          (mode ? ' chosen' : ''),
        i,
        '<i>' + label + '</i>',
      );
    }
    const brace = opts.find((a) => a.type === 'brace');
    const prior = s.contributions[E.edge(p.pos, i)];
    if (!mode && !busy && brace && (occupied || prior != null)) {
      const link = el('brace-link' + (prior != null ? ' completing' : ''), i, icon('brace', 18), 'button');
      link.style.translate = `${(cx(p.pos) - cx(i)) / 2 + 22}px ${(cy(p.pos) - cy(i)) / 2 + 22}px`;
      link.setAttribute('aria-label', brace.label + ' · ' + E.at(i));
      link.onclick = () => ringOpen(i, 'brace');
    }
    let b = el('tap', i, '', 'button');
    b.id = 'tap' + i;
    b.setAttribute(
      'aria-label',
      E.at(i) +
        ' ' +
        (trap ? 'trap' : E.tileType(i)) +
        (E.shored(i) ? ' · shored up' : '') +
        ' ' +
        occupants(i)
          .map((q) => q.name)
          .join(', ') +
        (target ? ' · ' + (mode || (t.seen ? 'move' : 'reveal')) : ''),
    );
    b.onclick = () => tap(i);
  }
  // Remind the explorer where they have AP banked toward a forced crossing.
  for (const [key, paid] of Object.entries(p.projects || {})) {
    const [kind, a, b] = key.split('-');
    if (kind !== 'cross' || !paid) continue;
    const mark = el('bank-mark', +a, `<span>${paid} banked</span>`);
    mark.style.translate = `${(cx(+b) - cx(+a)) / 2}px ${(cy(+b) - cy(+a)) / 2}px`;
    mark.setAttribute('aria-label', paid + ' AP banked toward crossing ' + E.at(+a) + ' to ' + E.at(+b));
  }
  // With actions living in the ring, show when your own tile has something to do.
  const own = options[p.pos]?.filter((a) => !a.disabled && !['move', 'reveal'].includes(a.type)) || [];
  if (own.length && !mode && !busy && !over) {
    const urgent = own.some((a) => ['escape', 'place', 'secure', 'rescue'].includes(a.type));
    const cue = el('own-cue' + (urgent ? ' urgent' : ''), p.pos, '<i></i><i></i><i></i>');
    cue.setAttribute('aria-hidden', 'true');
  }
  if (!guiding && trail.length > 1) {
    let d = trail.map((i, j) => (j ? ' L' : 'M') + (cx(i) + 38) + ' ' + (cy(i) + 43)).join('');
    board.insertAdjacentHTML(
      'beforeend',
      '<svg class="thread" width="380" height="380"><path d="' +
        d +
        '" fill="none" stroke="#b01e0b" stroke-linejoin="round" stroke-width="3.4"/><path d="' +
        d +
        '" fill="none" stroke="#ff6e39" stroke-width="1.25"/></svg>',
    );
  }
  renderParty();
  if (chapter != null) drawChapter(chapter);
  $('.status').innerHTML =
    '<div class="over">' +
    (chapter != null
      ? roman[chapter] + ' · ' + chapters[chapter][0]
      : s.race
        ? `Daily · <span class="race-time">${formatTime(raceTime())}</span>${s.race.target != null ? ' / ' + formatTime(s.race.target) : ''}`
        : s.daily
          ? 'Daily maze'
          : s.mode) +
    '</div><div class="count">Round ' +
    E.round() +
    ' / ' +
    E.mode().rounds +
    (chapter != null && s.race ? ` · <span class="race-time">${formatTime(raceTime())}</span>` : '') +
    '</div><div class="flair"><div class="gems">' +
    s.players.map((_, j) => '<i class="gem ' + (j < E.secureCount() ? 'lit' : '') + '"></i>').join('') +
    '</div></div>';
  $('.party-panel').innerHTML = partyPanel();
  if (s.trapResult) return showTrap(s.trapResult);
  let actor =
    `<button class="actor" style="--owner:${ownerColour(id)}" onclick="progress()"><div class="bust"><img src="` +
    playArt(p.role) +
    '"></div><div class="who"><h2>' +
    esc(p.name) +
    '</h2><small>' +
    E.roles[p.role][0] +
    ' · ' +
    E.at(p.pos) +
    `<span class="pocket" aria-label="${E.available(id)} tokens left">${[0, 1].map((j) => `<i class="${j < E.available(id) ? 'held' : ''}"></i>`).join('')}</span>` +
    '</small>' +
    turnQueue() +
    '</div><div class="vitals"><div class="life">' +
    [0, 1, 2, 3, 4].map((j) => icon('heart', 15, j < p.hp ? 'currentColor' : 'none')).join('') +
    '</div><div class="actions">' +
    Array.from({ length: Math.max(4, s.ap) }, (_, i) => i + 1)
      .map((j) => '<i class="ap ' + (s.ap >= j ? 'full' : '') + '"></i>')
      .join('') +
    ' AP</div></div></button>';
  // The ring handles every board action. The dock keeps the explorer, their
  // pack and End turn, plus Cancel while choosing a tile or guiding.
  const thumbs = [...new Set(p.items)]
    .slice(0, 4)
    .map((name) => `<i>${itemArt(name, 22)}</i>`)
    .join('');
  const satchel =
    `<button id="pack" class="cmd satchel-btn" onclick="runCommand('pack')">${icon('pack', 27)}` +
    (p.items.length ? '<b>' + p.items.length + '</b>' : '') +
    `<span>${guiding ? esc(p.name) + '’s pack' : 'Pack'}</span>${thumbs ? `<span class="thumbs">${thumbs}</span>` : ''}</button>`;
  let end = guiding
    ? '<button id="cancel-guide" class="gold" onclick="stopTarget()">Cancel</button>'
    : '<button id="end" class="gold" onclick="askEndTurn()">End turn</button>';
  let bar = satchel + end;
  if (s.pendingTurn)
    bar =
      '<button class="cmd" onclick="act(known[0])">' +
      icon('left') +
      'Turn left</button><h3>The curse</h3><button class="cmd" onclick="act(known[1])">' +
      icon('right') +
      'Turn right</button>';
  if (mode)
    bar =
      '<button class="cmd" onclick="stopTarget()">' +
      icon('back') +
      'Cancel</button><h3>Choose a tile</h3>' +
      icon(mode == 'hack' ? 'hack' : 'gem', 30);
  if (over) bar = '<button class="gold" style="margin:auto" onclick="result()">Results</button>';
  $('.dock').innerHTML = actor + '<div class="commands">' + bar + '</div>';
  notice();
  if (over) result();
  else if (s.hold) handoff();
  else if (warning) notice('Storage unavailable · session only');
}
// Upcoming turns after the current one, with the Minotaur hunt where it falls.
function turnQueue() {
  const seats = s.players.map((_, j) => j).filter((j) => E.inMaze(s.players[j]));
  if (!seats.length || s.won || s.lost) return '';
  const each = !E.mode().roundHunt,
    last = seats[seats.length - 1],
    start = Math.max(0, seats.indexOf(s.active)),
    queue = [];
  if (each || s.active === last) queue.push('hunt');
  for (let k = 1; queue.length < 5 && k <= seats.length * 2; k++) {
    const seat = seats[(start + k) % seats.length];
    queue.push(seat);
    if (each || seat === last) queue.push('hunt');
  }
  const names = queue.slice(0, 5).map((q) => (q === 'hunt' ? 'Minotaur hunt' : s.players[q].name));
  return (
    `<span class="queue" aria-label="Next turns: ${esc(names.join(', '))}"><em>Next</em>` +
    queue
      .slice(0, 5)
      .map((q) =>
        q === 'hunt'
          ? `<i class="hunt-turn">${icon('bull', 13)}</i>`
          : `<i style="--seat:${ownerColour(q)}"><img alt="" src="${playArt(s.players[q].role)}"></i>`,
      )
      .join('') +
    '</span>'
  );
}
function notice(text) {
  clearTimeout(toastTimer);
  let count = s.players.slice(s.active).filter(E.inMaze).length;
  let hint = inspect
    ? 'Tap a tile to inspect'
    : s.pendingTurn
      ? 'Choose your rotation'
      : mode
        ? mode === 'courier'
          ? 'Tap a glowing teammate to send or take'
          : 'Select a glowing tile'
        : s.openTurn
          ? 'Gate open · ' + E.at(s.gate)
          : E.minotaurPhaseDue()
            ? 'Hunt after this turn'
            : 'Hunt in ' + count + ' turns';
  $('.hunt').classList.toggle('long', text?.length > 48);
  $('.hunt').classList.toggle('msg', !!text);
  const bar = $('.hunt');
  bar.classList.remove('alarm');
  const countBadge = s.monsters.length > 1 ? '<b>×' + s.monsters.length + '</b>' : '';
  const effect =
    mode || inspect || s.pendingTurn
      ? ''
      : s.chapter != null
        ? chapterStatus()
        : regalia[s.modifier]
          ? `<span class="effect-label">${icon(chapterIcons[crownStart + s.modifier], 16)}${regalia[s.modifier].rule}</span>`
          : '';
  const guidance =
    s.control != null
      ? icon('compass', 20) + ' Guiding ' + esc(E.actor().name) + ' · ' + (mode ? hint : 'Choose an action')
      : '';
  const disarming = ['disarm', 'disable-item'].includes(mode)
    ? icon('key', 20) + ' Choose a trap · ' + (mode === 'disarm' ? 2 : 0) + ' AP'
    : '';
  bar.innerHTML = text || disarming || guidance || effect + icon('bull', 21) + countBadge + hint;
  bar.setAttribute(
    'aria-label',
    text ? bar.textContent : bar.textContent + ' · Minotaur movement · ' + s.monsters.length + ' on board',
  );
  if (text) toastTimer = setTimeout(() => notice(), 2700);
}
