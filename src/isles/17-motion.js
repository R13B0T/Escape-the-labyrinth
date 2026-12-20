const wait = (ms) => new Promise((resolve) => setTimeout(resolve, fast ? 25 : ms));
async function animate(el, frames, ms, ease = 'ease-in-out') {
  if (el && !fast)
    await el
      .animate(frames, { duration: fast ? 20 : ms, easing: ease, fill: 'forwards' })
      .finished.catch(() => {});
}
function burst(i) {
  if (fast) return;
  let a = el('wave', i);
  a.style.translate = '-12px -12px';
  setTimeout(() => a.remove(), 850);
}
function sparkles(i) {
  if (fast) return;
  for (let j = 0; j < 26; j++) {
    let a = el('spark', i);
    a.style.cssText +=
      ';position:absolute;pointer-events:none;z-index:26;margin:36px;width:5px;height:5px;background:#fff5bd;box-shadow:0 0 8px 2px #ffad27';
    let x = 57 * Math.sin(j * 2.4),
      y = 53 * Math.cos(j * 2.4);
    a.animate(
      [
        { transform: 'rotate(45deg) scale(.1)' },
        { transform: 'translate(' + x + 'px,' + y + 'px) rotate(45deg)', offset: 0.4 },
        { transform: 'translate(' + x * 1.25 + 'px,' + (y - 70) + 'px) rotate(45deg) scale(.1)', opacity: 0 },
      ],
      { duration: 740 + j * 16, fill: 'forwards' },
    ).finished.then(() => a.remove());
  }
}
// Walk cycles exist for figures 0–12: strides.webp rows 0–4, extra.webp rows 5–12.
const walkFrames = 12;
// Every figure keeps its own walk cycle, even after changing seats.
// Scale and position belong to the entire figure. Only the gait changes pose.
async function walk(node, from, to, monster, charging = false) {
  if (!node || from === to) return;
  const direction = Math.sign(cx(to) - cx(from)) || faces.get(node.id) || 1;
  const duration = charging ? 395 : monster ? 460 : 330;
  const start = node.style.transform;
  const departingGroup = node.classList.contains('shared');
  node.dataset.square = to;
  facePawn(node, direction);
  placeParty(from, node, duration);
  placeParty(to, node, duration);
  if (fast) return;
  const finish = node.style.transform;
  const arrivalLayer = node.style.zIndex;
  const gait = document.createElement('span');
  const figure = Number(node.dataset.figure);
  const extra = figure >= 5;
  node.style.zIndex = 22;
  let pose;
  if (figure > walkFrames || (monster ? s.bullSkin : s.skins?.[roleModels.indexOf(figure)]) != null) {
    // The Rogue and custom costumes stride with their own
    // art, a bob and lean, rather than borrowing another explorer's frames.
    const art = node.querySelector('img');
    pose = (art || gait).animate(
      [
        { translate: '0 0', rotate: '0deg' },
        { translate: '0 -7%', rotate: direction * 5 + 'deg', offset: 0.25 },
        { translate: '0 0', rotate: '0deg', offset: 0.5 },
        { translate: '0 -7%', rotate: direction * -4 + 'deg', offset: 0.75 },
        { translate: '0 0', rotate: '0deg' },
      ],
      { duration },
    );
  } else {
    gait.className = extra ? 'gait extra' : 'gait';
    gait.style.backgroundPositionY = (extra ? ((figure - 5) * 100) / 7 : figure * 25) + '%';
    gait.style.transform = 'scaleX(' + direction + ')';
    node.append(gait);
    node.classList.add('moving');
    pose = gait.animate(
      (extra ? [0, 1, 2, 3] : [5, 0, 1, 2, 3, 4])
        .map((n, k) => ({
          backgroundPositionX: n * (extra ? 100 / 3 : 20) + '%',
          offset: k / (extra ? 4 : 6),
          easing: 'steps(1, end)',
        }))
        .concat([{ backgroundPositionX: extra ? '100%' : '80%' }]),
      { duration, fill: 'forwards' },
    );
  }
  const stepping = monster ? 'danger' : 'step';
  foley(stepping, duration * 0.0003);
  foley(stepping, duration * 0.00082);
  const stride = departingGroup || node.classList.contains('shared') ? 0.54 : singleScale;
  const halfway = `translate3d(${(cx(from) + cx(to)) / 2}px,${(cy(from) + cy(to)) / 2}px,0) scale(${stride})`;
  const run = node.animate([{ transform: start }, { transform: halfway }, { transform: finish }], {
    duration,
    easing: charging ? 'linear' : 'cubic-bezier(.32,.06,.58,.98)',
  });
  try {
    await run.finished.catch(() => {});
  } finally {
    node.style.zIndex = arrivalLayer;
    pose.cancel();
    gait.remove();
    node.classList.remove('moving');
  }
  if (monster)
    board.animate(
      [
        { transform: 'translateY(1.8px)' },
        { transform: 'translateY(-.9px)' },
        { transform: 'translateY(0)' },
      ],
      150,
    );
}

// One row per starting mask, twelve rendered camera angles per quarter turn.
// Wrap through adjacent rows so light and shadow stay fixed to the room.
function angleFrames(mask, degrees) {
  const frames = [],
    n = Math.round((Math.abs(degrees) / 90) * 12);
  for (let k = 0; k <= n; k++) {
    const step = (k * Math.sign(degrees) + 96) % 48;
    const row = E.spin(mask, Math.floor(step / 12));
    frames.push({
      backgroundPosition: -112 * (step % 12) + 'px ' + -112 * row + 'px',
      offset: k / n,
      easing: 'steps(1,end)',
    });
  }
  return frames;
}
async function holdTile({ tile, degrees }) {
  const surface = $('#tile' + tile + ' .stone');
  if (!surface || fast) return;
  const sign = Math.sign(degrees);
  const shield = el('deco brace-flash', tile, icon('shield', 35, '#043d3b'));
  const motion = surface.animate(
    [
      { transform: 'none' },
      { transform: `translateY(-3px) rotate(${sign * 10}deg)`, offset: 0.31 },
      { transform: `rotate(${sign * -2}deg)`, offset: 0.43 },
      { transform: 'none', offset: 0.56 },
      { transform: 'none' },
    ],
    { duration: 820, easing: 'ease-in-out' },
  );
  try {
    await animate(
      shield,
      [
        { opacity: 0, scale: 0.78 },
        { opacity: 0, offset: 0.21 },
        { opacity: 1, scale: 1.08, offset: 0.36 },
        { opacity: 1, scale: 1, offset: 0.74 },
        { opacity: 0, scale: 1 },
      ],
      820,
    );
  } finally {
    motion.cancel();
    shield.remove();
  }
}
async function turnTiles(events) {
  const turns = new Map();
  for (const event of events) {
    if (!event.spin) continue;
    const { tile, degrees } = event.spin;
    const start = turns.get(tile) ?? {
      mask: event.before.seen[tile] ? event.before.masks[tile] : 0,
      degrees: 0,
    };
    start.degrees += degrees;
    start.scene = event.scene;
    turns.set(tile, start);
  }
  // Several rolls may hit the same square. Show one recoil per tile in
  // parallel with normal rotations, and report every stopped attempt.
  const blocked = events.filter((e) => e.blockedTurn).map((e) => e.blockedTurn);
  const held = new Map(blocked.map((b) => [b.tile, b]));
  const summary = { spins: turns.size, stopped: blocked.length };
  if (fast || (!turns.size && !held.size)) return summary;
  if (held.size) {
    notice('Shore Up · ' + [...held.keys()].map(E.at).join(' · '));
    foley('step', 0.27);
  }
  for (const link of board.querySelectorAll('.threshold')) {
    if (link.dataset.edge.split(' ').some((n) => turns.has(+n))) link.remove();
  }
  foley('stone');
  if (s.chapter != null) {
    // One pulse per group of rotations, with no additional turn delay.
    $('.vista .sky').animate([{ opacity: 0.3 }, { opacity: 1, offset: 0.35 }, { opacity: 0.3 }], 1160);
    board.animate(
      [{ outlineColor: 'transparent' }, { outlineColor: 'var(--chapter)' }, { outlineColor: 'transparent' }],
      1060,
    );
  }
  await Promise.all([
    ...[...held.values()].map(holdTile),
    ...[...turns].map(async ([i, { mask, degrees, scene }]) => {
      const tile = $('#tile' + i);
      if (!tile) return;
      const d = degrees > 540 ? degrees % 360 || 360 : degrees;
      const duration = 760 + Math.abs(d) * 0.88;
      const slab = document.createElement('div');
      slab.className = 'turning stone';
      tile.replaceChildren(slab);
      tile.classList.add('raised');
      const spin = slab.animate(angleFrames(mask, d), {
        duration: duration * 0.8,
        delay: duration * 0.1,
        easing: 'cubic-bezier(.29,.06,.54,.99)',
        fill: 'both',
      });
      try {
        await animate(
          tile,
          [
            { transform: 'translateY(0)' },
            { transform: 'translateY(-7px)', offset: 0.18 },
            { transform: 'translateY(-7px)', offset: 0.77 },
            { transform: 'translateY(1px)', offset: 0.95 },
            { transform: 'translateY(0)' },
          ],
          duration,
          'linear',
        );
      } finally {
        spin.cancel();
        tile.classList.remove('raised');
        tile.getAnimations().forEach((a) => a.cancel());
        tile.replaceChildren(stone(i, scene.masks[i], !scene.seen[i]));
      }
    }),
  ]);
  foley('step');
  return summary;
}

async function processEvents() {
  let events = s.events.splice(0);
  remember(events);
  let { spins, stopped } = await turnTiles(events),
    hunt = '',
    collapse = '',
    msg = '',
    searchResult;
  const repelFailed = events.some((event) => event.repelFailed);
  const hunters = new Map();
  for (let event of events) {
    if (event.damage) msg = esc(event.targetName) + ' −' + event.damage + ' HP';
    if (event.kind === 'Health') msg = esc(event.title);
    if (event.before && event.scene && ['Repellent', 'Teamwork'].includes(event.kind)) {
      for (const prev of event.before.monsters) {
        const next = event.scene.monsters.find((m) => m.id === prev.id);
        const pawn = $('#m' + prev.id);
        if (next) await walk(pawn, prev.pos, next.pos, true);
        else if (pawn) await animate(pawn, [{ opacity: 1 }, { opacity: 0 }], 180);
      }
    }
    if (event.monsterPath) {
      let { id, tiles } = event.monsterPath;
      hunters.set(
        id,
        (id ? 'Roamer ' : 'Minotaur ') +
          (event.kind.includes('Charge')
            ? 'charging'
            : event.kind == 'Movement roll'
              ? 'roaming'
              : event.kind === 'Noise'
                ? 'following noise'
                : 'tracking'),
      );
      hunt = [...hunters.values()].join(' · ');
      let node = $('#m' + id),
        from = event.before.monsters.find((m) => m.id === id).pos;
      const charging = event.kind.startsWith('Charge');
      if (charging && !fast) {
        notice((id ? 'Roamer' : 'Minotaur') + ' charging · ' + E.at(from) + ' → ' + E.at(tiles.at(-1)));
        for (const i of tiles) $('#tile' + i)?.classList.add('in-charge');
      }
      if (node)
        await animate(
          node,
          [
            { filter: 'brightness(1)' },
            { filter: 'brightness(1.7) drop-shadow(0 0 9px #ff5200)' },
            { filter: 'brightness(1)' },
          ],
          charging ? 530 : 310,
        );
      for (let to of tiles) {
        await walk(node, from, to, true, charging);
        if (charging) $('#tile' + to)?.classList.remove('in-charge');
        from = to;
      }
    }
    if (
      event.kind == 'Collapse' &&
      event.scene.collapsed[event.focusTile] &&
      !event.before.collapsed[event.focusTile]
    ) {
      collapse = E.at(event.focusTile) + ' fell';
      await animate($('#tile' + event.focusTile), [{ scale: 1 }, { scale: 0.4, opacity: 0 }], 360);
    }
    if (['Item card', 'Cursed item card', 'Search result'].includes(event.kind)) searchResult = event;
    if (['Trap disabled', 'Escape objective', 'Pedestal', 'Escape', 'Teamwork'].includes(event.kind))
      msg = event.title;
  }
  return { spins, stopped, hunt, collapse, msg, searchResult, repelFailed };
}
async function act(a) {
  if (!a || busy || a.disabled || !known.includes(a) || s.hold || s.trapResult || !running()) return;
  if (tutBlock('act', a)) return;
  busy = true;
  mode = '';
  inspect = false;
  closeSheet();
  let p = E.actor(),
    from = p.pos,
    gateWasOpen = s.openTurn,
    old = E.secureCount();
  try {
    const guided = s.control;
    startClock();
    a.run();
    E.finishCheck();
    if (guided == null && p.pos !== from) trail.push(p.pos);
    save();
    if (a.type !== 'search') document.querySelectorAll('.cue,.brace-link').forEach((a) => a.remove());
    if (['disable-item', 'disarm'].includes(a.type)) {
      const mark = $('#deco' + a.tile + ' .trap-emblem');
      foley('gate');
      if (mark)
        await animate(mark, [{ scale: 1 }, { scale: 1.3, offset: 0.32 }, { scale: 0, opacity: 0 }], 360);
      burst(a.tile);
    }
    if (a.type == 'hack' || a.type == 'rotate-item' || a.type == 'curse') notice('Turning ' + E.at(a.tile));
    if (p.pos != from) {
      await walk($('#p' + (guided ?? s.active)), from, p.pos, false);
    }
    if (['sense', 'torch', 'reveal'].includes(a.type)) {
      foley('die');
      await animate($('#tile' + a.tile), [{ transform: 'rotateY(0)' }, { transform: 'rotateY(90deg)' }], 220);
    }
    if (a.type == 'search') {
      foley('die');
      burst(a.tile);
      await wait(320);
    }
    let { msg, stopped, searchResult, repelFailed } = await processEvents();
    if (stopped) msg = 'Shore Up stopped the curse';
    if (a.type === 'shore') msg = 'Shore Up · Protected until your next turn';
    if (a.type === 'secure' && s.tiles[a.tile].tokens.length < 2)
      msg = 'AP banked · Secure with ' + esc(s.players[a.partner].name);
    finishRecord();
    save();
    busy = false;
    if (!s.trapResult && running() && !E.inMaze(E.player())) return await finishTurn();
    render();
    if (['sense', 'torch', 'reveal'].includes(a.type)) {
      busy = true;
      await animate(
        $('#tile' + a.tile),
        [{ transform: 'rotateY(-90deg)' }, { transform: 'rotateY(0)' }],
        220,
      );
      busy = false;
    }
    if (E.secureCount() > old || a.type == 'place') {
      burst(a.tile);
      sparkles(a.tile);
      foley('gate');
      msg = msg || 'Token placed';
    }
    if (a.type == 'recall') msg = 'Token recalled · ' + E.at(a.tile);
    if (a.banked != null && p.pos == from && a.type == 'force') msg = 'AP banked · ' + E.at(a.tile);
    if (!gateWasOpen && s.openTurn) {
      if (!fast) {
        burst(s.gate);
        sparkles(s.gate);
        $('#deco' + s.gate)?.animate([{ filter: 'brightness(2.8)' }, { filter: 'brightness(1)' }], 1400);
      }
      msg = 'Gate open · ' + E.at(s.gate);
    }
    if (searchResult && running() && !s.trapResult) showSearchResult(searchResult, p);
    else if (repelFailed && running() && !s.trapResult) showRepelFailed();
    else if (!s.trapResult && msg) notice(msg);
  } finally {
    busy = false;
  }
}
// Unused AP is lost, so ending a turn early asks first. The tutorial and
// an empty AP bar end straight away.
function askEndTurn() {
  if (busy || s.pendingTurn || s.trapResult) return;
  if (!s.ap || tut) return finishTurn();
  const p = E.actor();
  sheet(
    'End turn?',
    `<p>${esc(p.name)} still has ${s.ap} AP. Unused AP is lost when the turn ends.</p>` +
      // The safe choice sits where the thumb already is, so a double tap
      // on End turn keeps playing instead of ending the turn.
      `<button class="row" id="end-confirm" onclick="closeSheet();finishTurn()">End turn<span>Lose ${s.ap} AP</span></button>` +
      `<button class="gold" id="keep-playing" onclick="closeSheet()">Keep playing</button>`,
  );
}
async function finishTurn() {
  if (busy || s.pendingTurn || s.trapResult || tutBlock('end')) return;
  busy = true;
  try {
    startClock();
    if (!E.endTurn()) return;
    trail = [E.player().pos];
    save();
    clearTimeout(toastTimer);
    $('.hunt').innerHTML = icon('mark', 22);
    $('.hunt').classList.remove('msg', 'alarm');
    document.querySelectorAll('.cue,.pointer,.thread,.brace-link').forEach((a) => a.remove());
    let { spins, stopped, hunt, collapse, msg } = await processEvents();
    if (s.hold && s.solo) {
      s.hold = false;
      E.beginTurn();
      await processEvents();
    }
    finishRecord();
    save();
    trail = [E.player().pos];
    mode = '';
    inspect = false;
    busy = false;
    render();
    if (s.trapResult) return;
    if (!fast)
      $('.actor').animate(
        [
          { opacity: 0.25, translate: '18px 0' },
          { opacity: 1, translate: '0 0' },
        ],
        { duration: 360, easing: 'ease-out' },
      );
    if (!s.won && !s.lost)
      notice(
        [
          spins || !stopped ? spins + (spins == 1 ? ' tile' : ' tiles') + ' rotated' : '',
          stopped ? 'Shore Up stopped ' + stopped + (stopped === 1 ? ' rotation' : ' rotations') : '',
          hunt,
          collapse,
          msg,
        ]
          .filter(Boolean)
          .join(' · '),
      );
  } finally {
    busy = false;
  }
}
