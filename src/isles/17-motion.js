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
async function walk(node, from, to, monster) {
  if (!node) return;
  node.style.zIndex = 22;
  let x = cx(to) - cx(from),
    y = cy(to) - cy(from);
  foley(monster ? 'danger' : 'step');
  await animate(
    node,
    [
      { transform: 'translate(0,0)' },
      { transform: 'translate(' + x / 2 + 'px,' + (y / 2 - 10) + 'px) scale(1.08)' },
      { transform: 'translate(' + x + 'px,' + y + 'px)' },
    ],
    monster ? 480 : 310,
  );
  node.style.left = cx(to) + 'px';
  node.style.top = cy(to) + 'px';
  node.getAnimations().forEach((a) => a.cancel());
  if (monster) {
    foley('danger');
    if (!fast)
      board.animate([{ translate: '2px -3px' }, { translate: '-2px 2px' }, { translate: '0 0' }], 190);
  }
}
// Resolve every spin in the rules engine, then animate each affected tile once.
async function turnTiles(events) {
  const turns = new Map();
  for (const e of events) {
    if (!e.spin) continue;
    const { tile, degrees } = e.spin;
    turns.set(tile, { degrees: (turns.get(tile)?.degrees || 0) + degrees, scene: e.scene });
  }
  if (turns.size) foley('stone');
  await Promise.all(
    [...turns].map(async ([i, { degrees, scene }]) => {
      const a = $('#tile' + i);
      if (!a) return;
      const d = degrees > 540 ? degrees % 360 || 360 : degrees;
      a.style.zIndex = 3;
      await animate(
        a,
        [
          { transform: 'rotate(0deg)' },
          {
            transform: 'scale(1.115) rotate(' + d * 0.19 + 'deg)',
            filter: 'drop-shadow(0 0 6px #ffce61) brightness(1.43)',
            offset: 0.29,
          },
          { transform: 'scale(1.1) rotate(' + d + 'deg)', offset: 0.84 },
          { transform: 'rotate(' + d + 'deg)' },
        ],
        600 + Math.abs(d) * 0.62,
      );
      a.style.zIndex = '';
      a.getAnimations().forEach((f) => f.cancel());
      a.replaceChildren(stone(i, scene.masks[i], !scene.seen[i]));
    }),
  );
  return turns.size;
}
async function processEvents() {
  let events = s.events.splice(0);
  remember(events);
  let spins = await turnTiles(events),
    hunt = '',
    collapse = '',
    msg = '';
  const hunters = new Map();
  for (let event of events) {
    if (event.damage) msg = esc(event.targetName) + ' −' + event.damage + ' HP';
    if (event.kind === 'Trap triggered' || event.kind === 'Health' || event.kind === 'Repellent roll')
      msg = esc(event.title);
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
      if (node)
        await animate(
          node,
          [
            { filter: 'brightness(1)' },
            { filter: 'brightness(1.7) drop-shadow(0 0 9px #ff5200)' },
            { filter: 'brightness(1)' },
          ],
          310,
        );
      for (let to of tiles) {
        await walk(node, from, to, true);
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
    if (
      [
        'Item card',
        'Cursed item card',
        'Search result',
        'Escape objective',
        'Pedestal',
        'Escape',
        'Teamwork',
      ].includes(event.kind)
    )
      msg = event.kind == 'Item card' ? event.title + ' added to pack' : event.title;
  }
  return { spins, hunt, collapse, msg };
}
async function act(a) {
  if (!a || busy || a.disabled || !known.includes(a) || s.hold || !running()) return;
  busy = true;
  mode = '';
  inspect = false;
  closeSheet();
  let p = E.player(),
    from = p.pos,
    old = E.secureCount();
  try {
    const guided = s.control,
      prev = guided == null ? null : s.players[guided].pos;
    a.run();
    E.finishCheck();
    if (p.pos !== from) trail.push(p.pos);
    save();
    if (a.type === 'guide-to') await walk($('#p' + guided), prev, s.players[guided].pos, false);
    if (a.type !== 'search') document.querySelectorAll('.cue').forEach((a) => a.remove());
    if (a.type == 'hack' || a.type == 'rotate-item' || a.type == 'curse') notice('Turning ' + E.at(a.tile));
    if (p.pos != from) {
      await walk($('#p' + s.active), from, p.pos, false);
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
    let { msg } = await processEvents();
    finishRecord();
    save();
    busy = false;
    if (running() && !E.inMaze(p)) return await finishTurn();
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
    if (msg) notice(msg);
  } finally {
    busy = false;
  }
}
async function finishTurn() {
  if (busy || s.pendingTurn) return;
  busy = true;
  try {
    if (!E.endTurn()) return;
    trail = [E.player().pos];
    save();
    clearTimeout(toastTimer);
    $('.hunt').innerHTML = icon('mark', 22);
    $('.hunt').classList.remove('msg');
    document.querySelectorAll('.cue,.pointer,.thread').forEach((a) => a.remove());
    let { spins, hunt, collapse, msg } = await processEvents();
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
        [spins + (spins == 1 ? ' tile' : ' tiles') + ' rotated', hunt, collapse, msg]
          .filter(Boolean)
          .join(' · '),
      );
  } finally {
    busy = false;
  }
}
