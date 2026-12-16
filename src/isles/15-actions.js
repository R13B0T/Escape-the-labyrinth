const itemTypes = {
  Pick: 'pick',
  'Trap Disabler': 'disable-item',
  Torch: 'torch',
  Repellent: 'repellent',
  Medpac: 'medpac',
  'Rotate Tile': 'rotate-item',
};
function itemArt(name, size = 46) {
  const art = findArt[name];
  return art ? `<img src="${art}" alt="">` : icon('key', Math.round(size * 0.7));
}
// The pack opens as a satchel of item slots, then tokens and tile inspection.
function pack() {
  const p = E.actor(),
    id = s.control ?? s.active,
    names = [...new Set(p.items)];
  const slots = names.map((name) => {
    const type = itemTypes[name],
      action = known.find((a) => a.type == type && !a.disabled),
      copies = p.items.filter((i) => i === name).length;
    return `<button class="slot" ${action ? '' : 'aria-disabled="true"'} onclick="${action ? `chooseAction('${type}')` : `notice('${esc(name)} · nothing to use it on here')`}">
      <span class="slot-art">${itemArt(name)}${copies > 1 ? `<b>×${copies}</b>` : ''}</span>
      <strong>${name}</strong><small>${action ? action.price : 'Not here'}</small>
      <span class="slot-copy">${E.items[name]}</span></button>`;
  });
  while (slots.length < 6) slots.push('<span class="slot empty" aria-hidden="true"></span>');
  const role = roles[p.role];
  sheet(
    `${icon('pack', 24)} ${s.control != null ? esc(p.name) + '’s pack' : 'Pack'}`,
    `<div class="satchel">${slots.join('')}</div>
    ${s.control == null ? `<p class="role-note"><strong>${role[0]}</strong> · ${role[1]}</p>` : ''}
    <h3>Tokens · ${E.available(id)} left</h3>` +
      known
        .filter((a) => a.type == 'recall')
        .map((a) =>
          row(
            'Recall from ' + E.at(a.tile),
            'act(known[' + known.indexOf(a) + '])',
            s.tiles[a.tile].tokens.length == 2 ? 'Unsecure · 1 AP' : '1 AP',
            a.disabled,
          ),
        )
        .join('') +
      row('Inspect a tile', 'inspect=true;closeSheet();notice()'),
  );
  $('.sheet').classList.add('pack-sheet');
}
function chooseAction(type) {
  if (busy) return;
  closeSheet();
  let arr = known.filter((a) => a.type === type && !a.disabled);
  if (type === 'guide' && arr.length > 1) return sheet('Guide a teammate', list(arr));
  if (arr.length === 1 && !['disarm', 'disable-item', 'brace'].includes(type)) return act(arr[0]);
  if (!arr.length) return;
  mode = type;
  render();
}
function runCommand(type) {
  if (busy) return;
  if (type == 'pack') return pack();
  chooseAction(type);
}
function stopTarget() {
  if (busy) return;
  if (!mode && s.control != null) {
    s.control = null;
    inspect = false;
    save();
  }
  mode = '';
  render();
}
function tap(i) {
  if (busy) return;
  if ((mode === 'hack' || mode === 'rotate-item') && E.shored(i))
    return notice('Shore Up protects ' + E.at(i));
  let arr = options[i].filter((a) => !mode || a.type == mode),
    live = arr.filter((a) => !a.disabled);
  // A lone Move or Reveal takes one tap when Quick taps is on. Everything else
  // opens the ring, so a single tap can never recall a token or spend AP by accident.
  if (quick && !inspect && !mode && live.length === 1 && ['move', 'reveal'].includes(live[0].type))
    return act(live[0]);
  inspect = false;
  if ((mode == 'hack' || mode == 'rotate-item') && arr.length == 2) {
    document.querySelectorAll('.cue').forEach((a) => a.remove());
    el('cue chosen', i);
    $('.commands').innerHTML =
      '<button class="cmd" onclick="stopTarget()">' +
      icon('back') +
      'Cancel</button>' +
      arr
        .map(
          (a) =>
            '<button class="cmd call" id="angle' +
            a.turns +
            '" onclick="act(known[' +
            known.indexOf(a) +
            '])">' +
            icon(a.turns === 2 ? 'halfturn' : 'right', 27) +
            90 * a.turns +
            '°</button>',
        )
        .join('');
    notice('Rotate ' + E.at(i) + ' · ' + arr[0].price);
    return;
  }
  if (mode && arr.length == 1 && !arr[0].disabled) return act(arr[0]);
  if (!ringOpen(i))
    notice(
      mode ? 'Choose a glowing tile' : E.at(i) + ' · ' + (s.tiles[i].seen ? E.tileType(i) : 'Unexplored'),
    );
}
