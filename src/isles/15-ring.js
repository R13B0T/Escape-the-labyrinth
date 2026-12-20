// Radial tile menu. Tapping a tile fans its actions out around it, toward the
// board centre, so the maze stays in view and edge tiles never push buttons off.
const ringLook = {
  move: ['forward', 'Move'],
  reveal: ['sense', 'Reveal'],
  force: ['fist', 'Force'],
  brace: ['brace', 'Brace'],
  hack: ['hack', 'Hack'],
  'rotate-item': ['hack', 'Rotate'],
  search: ['search', 'Search'],
  place: ['place', 'Place'],
  recall: ['recall', 'Recall'],
  rescue: ['heal', 'Rescue'],
  heal: ['heal', 'Heal'],
  guide: ['compass', 'Guide'],
  shore: ['shield', 'Shore up'],
  hunter: ['bull', 'Repel'],
  repellent: ['bull', 'Repellent'],
  disarm: ['key', 'Disarm'],
  'disable-item': ['key', 'Disabler'],
  pick: ['lock', 'Pick'],
  torch: ['fire', 'Torch'],
  medpac: ['heal', 'Medpac'],
  sense: ['sense', 'Second sight'],
  escape: ['escape', 'Escape'],
  secure: ['gem', 'Secure'],
  curse: ['right', 'Curse'],
  courier: ['share', 'Hand off'],
};
function ringClose() {
  board.querySelectorAll('.ring,.ring-veil').forEach((n) => n.remove());
  board.classList.remove('ringing');
}
function ringGroups(i) {
  const groups = [];
  for (const a of options[i].filter((a) => !mode || a.type === mode)) {
    let g = groups.find((g) => g.type === a.type);
    if (!g) groups.push((g = { type: a.type, items: [] }));
    g.items.push(a);
  }
  return groups;
}
const ringCost = (a) => (a.price.match(/\d+ AP/) || [''])[0];
const portrait = (seat) => `<img alt="" src="${imgs[figureFor(seat)]}">`;
// Current health as five hearts, filled then hollow, so a Medic can see who needs it most.
// Drawn as icons, not the ♥ character: iOS turns that into a red emoji that
// ignores colour, so empty hearts looked full.
const ringHearts = (hp) =>
  `<span class="hearts" aria-hidden="true">${[0, 1, 2, 3, 4].map((j) => icon('heart', 11, j < hp ? 'currentColor' : 'none')).join('')}</span>`;
function ringAction(a, sub) {
  const [pic, name] = ringLook[a.type] || ['mark', a.label];
  const seat = a.target ?? a.partner;
  let art = icon(pic, 24),
    label = name;
  if (a.type === 'recall' && /unsecure/i.test(a.label)) label = 'Unsecure';
  if (a.turns && sub) {
    art = icon('turn' + a.turns, 26);
    label = a.turns * 90 + '°';
  } else if (a.type === 'curse') {
    art = icon(a.dir < 0 ? 'left' : 'right', 24);
    label = a.dir < 0 ? 'Turn left' : 'Turn right';
  } else if (a.type === 'courier') {
    art = itemArt(a.item, 30);
    label = a.item;
  } else if ((a.type === 'heal' || a.type === 'rescue') && !sub && a.target != null) {
    // A single heal target still shows who it is, with their health underneath.
    art = portrait(a.target);
    label = name + ' ' + s.players[a.target].name;
  } else if (a.type === 'secure' && !sub) {
    art = portrait(a.partner);
    label = 'Secure';
  } else if (sub && seat != null) {
    art = portrait(seat);
    label = s.players[seat].name;
  } else if (sub && a.monster != null) label = a.monster ? 'Roaming' : 'Large';
  // Banked actions (forced crossings, joint placements) show progress as pips:
  // gold is already banked, cyan is paid by this tap, hollow is still owed.
  let cost = ringCost(a),
    small = '',
    pips = null;
  let said = '';
  if (a.type === 'courier') small = (a.give ? 'To ' : 'From ') + s.players[a.target].name;
  if ((a.type === 'heal' || a.type === 'rescue') && a.target != null) {
    const hp = s.players[a.target].hp;
    small = hp ? ringHearts(hp) : 'Down';
    said = hp ? hp + ' of 5 health' : 'Down';
  }
  if (a.turns && sub) small = a.turns + (a.turns > 1 ? ' turns' : ' turn') + ' ↻';
  if (a.project) {
    const total = a.banked + a.cost,
      pay = Math.min(s.ap, a.cost);
    pips = Array.from({ length: total }, (_, k) =>
      k < a.banked ? 'banked' : k < a.banked + pay ? 'paying' : '',
    );
    if (a.cost > s.ap && s.ap) {
      cost = 'Bank ' + s.ap;
      small = 'Pay ' + pay + ' now · ' + (a.cost - pay) + ' later';
    } else if (a.banked) small = a.banked + ' of ' + total + ' banked';
  }
  return {
    type: a.type,
    art,
    label,
    cost,
    small,
    pips,
    said,
    note: !!small,
    hp: !!said,
    off: a.disabled,
    face:
      seat != null && (sub || ((a.type === 'heal' || a.type === 'rescue') && a.target != null))
        ? ownerColour(seat)
        : '',
    run: () => (a.disabled ? notice(a.label + (a.price ? ' · ' + a.price : '')) : (ringClose(), act(a))),
  };
}
function ringPerson(q) {
  const bull = q.img === 4,
    hp = bull ? 0 : s.players[q.img].hp;
  return {
    art: portrait(q.img),
    label: bull ? q.name.replace(/ Minotaur$/, '') : q.name,
    small: bull ? 'Minotaur' : hp ? ringHearts(hp) : 'Down',
    said: bull ? '' : hp ? hp + ' of 5 health' : 'Down',
    hp: !bull && hp > 0,
    person: true,
    current: q.active,
    face: bull ? '#ff5a2a' : ownerColour(q.img),
    run: () => notice(q.name + ' · ' + q.detail),
  };
}
// Returns false when the tile has nothing to show, so the caller can explain why.
function ringOpen(i, open = null, page = 0) {
  if (busy) return false;
  ringClose();
  const groups = ringGroups(i),
    people = occupants(i),
    // While choosing a target for one action, the ring shows only that action.
    crowd = !mode && (people.length > 1 || (people.length === 1 && !people[0].active)),
    choices = groups.length + (crowd ? 1 : 0);
  if (!choices) return false;
  // Skip a level when there is only one thing to open.
  if (!open && !groups.length) open = 'party';
  if (!open && choices === 1 && groups[0].items.length > 1) open = groups[0].type;
  let petals;
  if (open === 'party') petals = people.map(ringPerson);
  else if (open) petals = groups.find((g) => g.type === open).items.map((a) => ringAction(a, true));
  else {
    petals = groups.map((g) =>
      g.items.length > 1
        ? {
            ...ringAction(g.items[0]),
            label: ringLook[g.type]?.[1] || g.items[0].label,
            small: '',
            note: false,
            pips: null,
            cost: '',
            off: g.items.every((a) => a.disabled),
            art: icon(ringLook[g.type]?.[0] || 'mark', 24),
            face: '',
            parent: true,
            run: () => ringOpen(i, g.type),
          }
        : ringAction(g.items[0]),
    );
    if (crowd)
      petals.push({
        art: `<span class="faces">${people
          .slice(0, 2)
          .map((q) => portrait(q.img))
          .join('')}</span>`,
        type: 'party',
        label: 'On tile',
        cost: people.length + '',
        parent: true,
        run: () => ringOpen(i, 'party'),
      });
  }
  // A large Courier hand-off can exceed the eight spaces around the tile.
  if (petals.length > 8) {
    const pages = Math.ceil(petals.length / 7);
    petals = petals.slice(page * 7, page * 7 + 7);
    petals.push({
      type: 'more',
      parent: true,
      label: 'More',
      cost: page + 1 + '/' + pages,
      art: icon('forward', 24),
      run: () => ringOpen(i, open, (page + 1) % pages),
    });
  }
  const back = open && choices > 1;
  const x = cx(i) + 38,
    y = cy(i) + 38,
    n = petals.length,
    tall = petals.some((p) => p.small),
    radius = n > 5 || tall ? 92 : 80,
    step = n > 1 ? Math.min(tall ? 76 : 62, 300 / (n - 1)) : 0,
    centre = Math.abs(x - 190) + Math.abs(y - 190) < 1 ? -90 : (Math.atan2(190 - y, 190 - x) * 180) / Math.PI,
    start = centre - ((n - 1) * step) / 2;
  const veil = document.createElement('div');
  veil.className = 'ring-veil';
  veil.style.background = `radial-gradient(circle at ${x + 6}px ${y + 6}px, transparent 46px, #00080ab8 130px)`;
  veil.onclick = ringClose;
  const ring = document.createElement('div');
  ring.className = 'ring';
  ring.style.cssText = `left:${x}px;top:${y}px`;
  ring.innerHTML = '<div class="focus"></div>';
  // Keep the explorers visible: on an occupied tile the hub moves to the corner.
  const hub = document.createElement('button');
  hub.className = 'hub' + (people.length ? ' aside' : '');
  hub.setAttribute('aria-label', back ? 'Back' : 'Close');
  hub.innerHTML = icon(back ? 'back' : 'close', 17);
  hub.onclick = () => (back ? ringOpen(i) : ringClose());
  ring.append(hub);
  board.classList.add('ringing');
  board.append(veil, ring);
  placePetals(ring, petals, start, step, radius, { x, y });
  const kind = s.tiles[i].seen ? E.tileType(i) : 'unexplored';
  notice(E.at(i) + ' · ' + kind[0].toUpperCase() + kind.slice(1));
  return true;
}
// Measure in board pixels, independent of phone scaling and the opening animation.
function fitTileRing(buttons, fan, { x, y }) {
  const labels = buttons.map((button) => button.querySelector('em'));
  const sizes = labels.map((label) => ({ w: label.offsetWidth, h: label.offsetHeight }));
  // Keep even a long unbroken custom name inside its slot.
  const boxes = sizes.map(({ w, h }, k) => {
    if (h > 44) labels[k].style.scale = 44 / h;
    const cx = x + fan[k][0],
      cy = y + fan[k][1],
      half = Math.max(32, w / 2);
    return { left: cx - half, right: cx + half, top: cy - 30, bottom: cy + 29 + Math.min(h, 44) };
  });
  const focus = { left: x - 38, right: x + 38, top: y - 38, bottom: y + 38 };
  const overlaps = (a, b) =>
    a.left < b.right + 4 && a.right > b.left - 4 && a.top < b.bottom + 4 && a.bottom > b.top - 4;
  // Keep the original fan wherever it fits, including labels and AP badges.
  if (
    boxes.every(
      (a, k) =>
        a.left >= 4 &&
        a.right <= 376 &&
        a.top >= 4 &&
        a.bottom <= 376 &&
        !overlaps(a, focus) &&
        !boxes.slice(0, k).some((b) => overlaps(a, b)),
    )
  )
    return fan;

  // Pack the nearest slots around the highlighted tile. Only move a row or
  // column inward when its labels would cross the board edge.
  function axis(c, size) {
    const gap = 5,
      step = Math.max(76, size) + gap,
      edge = size / 2 + gap;
    const first = c === 190 ? c - step : c < 190 ? c : c - 2 * step;
    const start = Math.max(edge, Math.min(380 - edge - 2 * step, first));
    return [start - c, start + step - c, start + 2 * step - c];
  }
  const width = Math.max(...boxes.map((b) => b.right - b.left));
  const height = Math.max(...boxes.map((b) => b.bottom - b.top));
  const slots = axis(y, height).flatMap((dy) => axis(x, width).map((dx) => [dx, dy]));
  const distance = ([dx, dy]) => dx * dx + dy * dy;
  slots.sort((a, b) => distance(a) - distance(b));
  // The nearest slot belongs to the tile. Centre the rest including the label.
  const spots = slots.slice(1, buttons.length + 1).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  return spots.map(([dx, dy]) => [dx, dy + 30 - height / 2]);
}
// Shared by the tile ring and the pack ring. Fills the fan in reading order.
function placePetals(ring, petals, start, step, radius, tile = null) {
  const fan = petals
    .map((_, k) => {
      const angle = ((start + k * step) * Math.PI) / 180;
      return [Math.round(Math.cos(angle) * radius), Math.round(Math.sin(angle) * radius)];
    })
    .sort((a, b) => (tile ? a[1] - b[1] || a[0] - b[0] : a[0] - b[0]));
  const buttons = petals.map((p) => {
    const b = document.createElement('button');
    b.className =
      'opt' +
      (p.parent ? ' parent' : '') +
      (p.person ? ' person' : '') +
      (p.item ? ' item' : '') +
      (p.current ? ' current' : '') +
      (p.off ? ' off' : '') +
      (p.note ? ' note' : '') +
      (p.hp ? ' hp' : '');
    if (p.face) b.style.setProperty('--face', p.face);
    b.setAttribute(
      'aria-label',
      p.label + (p.small ? ' · ' + (p.said || p.small) : '') + (p.cost ? ' · ' + p.cost : ''),
    );
    if (p.type) b.dataset.type = p.type;
    if (p.off) b.setAttribute('aria-disabled', 'true');
    b.innerHTML =
      p.art +
      (p.cost ? `<b>${p.cost}</b>` : '') +
      `<em>${esc(p.label)}${p.pips ? `<span class="pips">${p.pips.map((kind) => `<i class="${kind}"></i>`).join('')}</span>` : ''}${p.small ? `<small>${p.type === 'courier' ? esc(p.small) : p.small}</small>` : ''}</em>`;
    b.onclick = (e) => {
      e.stopPropagation();
      if (!busy) p.run();
    };
    return b;
  });
  ring.append(...buttons);
  const spots = tile ? fitTileRing(buttons, fan, tile) : fan;
  buttons.forEach((button, k) => {
    const [dx, dy] = spots[k];
    button.style.left = dx + 'px';
    button.style.top = dy + 'px';
    button.style.setProperty('--fx', -dx + 'px');
    button.style.setProperty('--fy', -dy + 'px');
  });
}
// Pack fans out above its dock button: items with their count top right and
// cost underneath, then token recall and tile inspection.
function packClose() {
  document.querySelectorAll('.pack-layer').forEach((n) => n.remove());
}
function packOpen() {
  if (busy || tutBlock('pack')) return;
  ringClose();
  packClose();
  const p = E.actor(),
    button = $('#pack'),
    game = $('.game');
  if (!button) return;
  const petals = [...new Set(p.items)].map((name) => {
    const type = itemTypes[name],
      action = known.find((a) => a.type === type && !a.disabled),
      copies = p.items.filter((i) => i === name).length;
    return {
      type,
      item: true,
      art: itemArt(name, 44),
      label: name,
      cost: copies > 1 ? '×' + copies : '',
      small: action ? ringCost(action) || 'Free' : 'Not here',
      note: true,
      off: !action,
      run: () => (action ? (packClose(), chooseAction(type)) : notice(name + ' · nothing to use it on here')),
    };
  });
  // The Courier's hand-off lives in the Pack too, so it can be found. It marks
  // the teammates in reach, then their tile's ring offers send or take.
  if (p.role === 11 && s.control == null) {
    const live = known.some((a) => a.type === 'courier' && !a.disabled),
      reach = s.players.some((q, j) => j !== s.active && E.inMaze(q) && E.dist(p.pos, q.pos) <= 2),
      why = s.couriered
        ? 'Used this turn'
        : !reach
          ? 'No one in reach'
          : live
            ? ''
            : s.ap
              ? 'Nothing to pass'
              : 'Needs 1 AP';
    petals.push({
      type: 'courier',
      art: icon('share', 24),
      label: 'Hand off',
      small: why || '1 AP',
      note: true,
      off: !!why,
      run: () => (why ? notice('Hand off · ' + why) : (packClose(), chooseAction('courier'))),
    });
  }
  for (const a of known.filter((a) => a.type === 'recall'))
    petals.push({
      type: 'recall',
      art: icon('recall', 24),
      label: 'Recall',
      small: E.at(a.tile) + ' · ' + ringCost(a),
      note: true,
      off: a.disabled,
      run: () => (a.disabled ? notice(a.label) : (packClose(), act(a))),
    });
  petals.push({
    type: 'inspect',
    art: icon('sense', 24),
    label: 'Inspect',
    small: 'Any tile',
    note: true,
    run: () => {
      packClose();
      inspect = true;
      notice();
    },
  });
  const n = petals.length,
    radius = n > 4 ? 136 : 120,
    step = n > 1 ? Math.min(44, 120 / (n - 1)) : 0,
    spread = (n - 1) * step,
    start = -90 - spread / 2,
    half = radius * Math.sin((spread / 2) * (Math.PI / 180)) + 44;
  // Centre the fan on the Pack button, nudged inward so no item leaves the screen.
  const scale = game.getBoundingClientRect().width / game.offsetWidth || 1,
    g = game.getBoundingClientRect(),
    r = button.getBoundingClientRect(),
    x = Math.min(Math.max((r.left + r.width / 2 - g.left) / scale, half), game.offsetWidth - half),
    y = (r.top + r.height / 2 - g.top) / scale;
  const layer = document.createElement('div');
  layer.className = 'pack-layer';
  layer.onclick = packClose;
  const ring = document.createElement('div');
  ring.className = 'ring pack-ring';
  ring.style.cssText = `left:${x}px;top:${y}px`;
  const hub = document.createElement('button');
  hub.className = 'hub';
  hub.setAttribute('aria-label', 'Close pack');
  hub.innerHTML = icon('close', 17);
  hub.onclick = (e) => {
    e.stopPropagation();
    packClose();
  };
  ring.append(hub);
  placePetals(ring, petals, start, step, radius);
  layer.append(ring);
  game.append(layer);
  if (!p.items.length) notice('Pack is empty · search floor tiles to find items');
}
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (board.querySelector('.ring')) ringClose();
  packClose();
});
