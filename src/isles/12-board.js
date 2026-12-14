let options, known;
function render() {
  clearTimeout(toastTimer);
  board.replaceChildren();
  const p = E.player(),
    id = s.active,
    over = s.lost || s.won;
  const chapter = s.chapter;
  $('.game').classList.toggle('journey', chapter != null);
  $('.vista').style.cssText = chapter == null ? '' : sceneStyle(chapter);
  if (chapter != null) {
    const palette = ['#ffd289', '#64f9ef', '#e9b8ff', '#ffac65', '#fff1ac', '#ff9288'];
    const filters = [
      'sepia(.56)',
      'saturate(1.6)',
      'hue-rotate(90deg)',
      'sepia(.7) hue-rotate(-35deg)',
      'sepia(.4) brightness(1.2)',
      'hue-rotate(153deg)',
    ];
    $('.game').style.setProperty('--chapter', palette[chapter]);
    $('.game').style.setProperty('--tint', filters[chapter]);
  }
  if (s.control != null) mode = 'guide-to';
  if (s.pendingTurn) mode = '';
  const direction = E.adjacent;
  options = E.cells.map((i) => E.options(i));
  known = options.flat();
  for (let [i, t] of s.tiles.entries()) {
    if (t.collapsed) continue;
    let a = el(t.seen ? 'tile' : 'tile shrouded', i);
    a.id = 'tile' + i;
    a.append(stone(i, t.mask, !t.seen));
    if (t.seen && t.kind === 'pedestal') {
      el('deco', i, shrine(t.tokens.length == 2)).id = 'deco' + i;
      if (s.players.some((q) => E.inMaze(q) && q.pos == i))
        $('#deco' + i).style.cssText +=
          ';scale:.48;translate:-22px -18px;filter:drop-shadow(0 0 3px #fff2b4)';
      for (let j = 0; j < 2; j++)
        el(
          'deco',
          i,
          '<span class="token" style="background:' +
            (colors[t.tokens[j]] || '#281d0c') +
            ';left:' +
            (25 + j * 15) +
            'px"></span>',
        ).style.zIndex = 13;
    }
    if (t.seen && t.kind === 'gate') el('deco', i, gate());
    if (t.searched) el('searched', i, icon('search', 13));
    if (
      s.engineer &&
      Math.abs((i % 5) - (s.engineer.tile % 5)) <= 1 &&
      Math.abs(cy(i) - cy(s.engineer.tile)) <= 76
    )
      a.classList.add('guarded');
    direction[i].forEach((to, d) => {
      if (to < 0) return;
      const link = E.edge(i, to);
      if (s.links[link] || s.contributions[link] != null)
        el('bridge ' + (s.links[link] ? '' : 'partial'), i, '<i></i>').style.rotate = d * 90 + 'deg';
    });
    if (E.tileType(i) === 'trap') el('deco', i, '<div style="color:#882b0b;font:bold 29px Sans">!</div>');
    let opts = options[i].filter((a) => !a.disabled),
      target = mode
        ? opts.some((a) => a.type === mode)
        : opts.some((a) => ['move', 'reveal'].includes(a.type));
    let occupied = s.players.some((q) => E.inMaze(q) && q.pos == i) || s.monsters.some((m) => m.pos == i);
    if (target && !busy) {
      let label = mode
        ? icon(mode == 'hack' ? 'hack' : mode == 'heal' ? 'heal' : 'gem', 15)
        : t.seen
          ? ''
          : icon('sense', 15);
      el(
        'cue' +
          (t.seen && t.kind == 'pedestal' && !occupied ? ' altarMove' : '') +
          (occupied || (t.seen && t.kind != 'floor') ? ' lift' : '') +
          (mode ? ' chosen' : ''),
        i,
        '<i>' + label + '</i>',
      );
    }
    let b = el('tap', i, '', 'button');
    b.id = 'tap' + i;
    b.setAttribute(
      'aria-label',
      E.at(i) + ' ' + E.tileType(i) + (target ? ' · ' + (mode || (t.seen ? 'move' : 'reveal')) : ''),
    );
    b.onclick = () => tap(i);
  }
  if (trail.length > 1) {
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
  let units = s.players
    .map((q, j) => ({ i: q.pos, id: 'p' + j, img: j, alive: E.inMaze(q) }))
    .filter((u) => u.alive)
    .concat(s.monsters.map((m) => ({ i: m.pos, id: 'm' + m.id, img: 4 })));
  for (let u of units) {
    let peers = units.filter((y) => y.i == u.i),
      active = u.img === id;
    let a = el(
      'pawn' + (active ? ' active' : '') + (u.img == 4 ? ' bull' : ''),
      u.i,
      '<img draggable="false" src="' +
        imgs[u.img] +
        '">' +
        (active
          ? '<svg class="pointer" width="26" height="19"><path fill="#ffce56" stroke="#fff8b5" stroke-width="1.5" d="M2 3L13 7L24 3L13 16Z"/></svg>'
          : ''),
    );
    a.id = u.id;
    if (u.img < 4 && !s.players[u.img].hp) a.classList.add('down');
    if (peers.length > 1) {
      const k = peers.indexOf(u),
        cols = peers.length > 4 ? 3 : 2,
        rows = Math.ceil(peers.length / cols);
      a.style.translate =
        ((k % cols) - (cols - 1) / 2) * (cols === 3 ? 23 : 32) +
        'px ' +
        (Math.floor(k / cols) - (rows - 1) / 2) * (rows === 3 ? 22 : 28) +
        'px';
      a.style.scale = cols === 3 ? 0.35 : rows === 2 ? 0.51 : 0.69;
    }
  }
  $('.status').innerHTML =
    '<div class="over">' +
    (chapter != null ? roman[chapter] + ' · ' + chapters[chapter][0] : s.daily ? 'Daily maze' : s.mode) +
    '</div><div class="count">Round ' +
    E.round() +
    ' / ' +
    E.mode().rounds +
    '</div><div class="flair"><div class="gems">' +
    s.players.map((_, j) => '<i class="gem ' + (j < E.secureCount() ? 'lit' : '') + '"></i>').join('') +
    '</div></div>';
  let actor =
    '<button class="actor" onclick="progress()"><div class="bust"><img src="' +
    imgs[id] +
    '"></div><div class="who"><h2>' +
    esc(p.name) +
    '</h2><small>' +
    E.roles[p.role][0] +
    ' · ' +
    E.at(p.pos) +
    '</small></div><div class="vitals"><div class="life">' +
    [0, 1, 2, 3, 4].map((j) => icon('heart', 15, j < p.hp ? 'currentColor' : 'none')).join('') +
    '</div><div class="actions">' +
    Array.from({ length: Math.max(4, s.ap) }, (_, i) => i + 1)
      .map((j) => '<i class="ap ' + (s.ap >= j ? 'full' : '') + '"></i>')
      .join('') +
    ' AP</div></div></button>';
  let has = (t) => known.some((a) => a.type == t && !a.disabled);
  let [ability, title, pic] = {
    0: ['guide', 'Guide', 'compass'],
    1: ['heal', 'Heal', 'heal'],
    2: ['hack', 'Hack', 'hack'],
    4: ['shore', 'Shore up', 'escape'],
    6: ['sense', 'Sense', 'sense'],
    8: ['hunter', 'Repel', 'bull'],
  }[p.role] || ['role', 'Ability', 'mark'];
  let primary = ['escape', 'place', 'secure', 'rescue', 'search'].find(has) || 'search';
  function cmd(type, title, pic = type, extras = '') {
    return (
      '<button id="' +
      type +
      '" class="cmd ' +
      (primary == type && type != 'search' ? 'call' : '') +
      '" onclick="runCommand(\'' +
      type +
      '\')" ' +
      (type != 'pack' && type != 'role' && !has(type) ? 'disabled' : '') +
      '>' +
      icon(pic, 27) +
      extras +
      title +
      '</button>'
    );
  }
  let end = '<button id="end" class="gold" onclick="finishTurn()">End turn</button>';
  let bar =
    cmd(
      primary,
      { escape: 'Escape', search: 'Search', place: 'Place token', secure: 'Secure', rescue: 'Rescue' }[
        primary
      ],
      primary == 'secure' ? 'place' : primary == 'rescue' ? 'heal' : primary,
    ) +
    cmd('pack', 'Pack', 'pack', p.items.length ? '<b>' + p.items.length + '</b>' : '') +
    cmd(ability, title, pic) +
    end;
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
function notice(text) {
  clearTimeout(toastTimer);
  let count = s.players.slice(s.active).filter(E.inMaze).length;
  let hint = inspect
    ? 'Tap a tile to inspect'
    : s.pendingTurn
      ? 'Choose your rotation'
      : mode
        ? 'Select a glowing tile'
        : s.openTurn
          ? 'Gate open · ' + E.at(s.gate)
          : E.minotaurPhaseDue()
            ? 'Hunt after this turn'
            : 'Hunt in ' + count + ' turns';
  $('.hunt').classList.toggle('long', text?.length > 48);
  $('.hunt').classList.toggle('msg', !!text);
  $('.hunt').innerHTML = text || icon('bull', 21) + hint;
  if (text) toastTimer = setTimeout(() => notice(), 2700);
}
