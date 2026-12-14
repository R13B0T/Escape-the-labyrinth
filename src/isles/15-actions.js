function pack() {
  let m = {
      Pick: 'pick',
      Torch: 'torch',
      Repellent: 'repellent',
      Medpac: 'medpac',
      'Rotate Tile': 'rotate-item',
    },
    p = E.player();
  let items = [...new Set(p.items)]
    .map((name) => {
      let type = m[name],
        ok = known.some((a) => a.type == type && !a.disabled);
      return (
        row(name, "chooseAction('" + type + "')", ok ? '1 AP' : 'Unavailable', !ok) +
        '<p>' +
        E.items[name] +
        '</p>'
      );
    })
    .join('');
  sheet(
    'Pack',
    (items || '<p>No items yet.</p>') +
      '<h3>Tokens · ' +
      E.available(s.active) +
      ' left</h3>' +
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
}
function chooseAction(type) {
  if (busy) return;
  closeSheet();
  let arr = known.filter((a) => a.type === type && !a.disabled);
  if (arr.length === 1) return act(arr[0]);
  if (!arr.length) return;
  mode = type;
  render();
}
function runCommand(type) {
  if (busy) return;
  if (type === 'role') return sheet(roles[E.player().role][0], '<p>' + roles[E.player().role][1] + '</p>');
  if (type == 'pack') return pack();
  chooseAction(type);
}
function stopTarget() {
  if (busy) return;
  if (s.control != null) return act(known.find((a) => a.type === 'cancel'));
  mode = '';
  render();
}
function tap(i) {
  if (busy) return;
  let arr = options[i].filter((a) => !mode || a.type == mode),
    direct = arr.find((a) => !a.disabled && (a.type == 'move' || a.type == 'reveal' || a.type == 'guide-to'));
  if (direct && !inspect && quick) return act(direct);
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
            icon('hack', 27) +
            90 * a.turns +
            '°</button>',
        )
        .join('');
    notice('Rotate ' + E.at(i) + ' · 1 AP');
    return;
  }
  if (mode && arr.length == 1 && !arr[0].disabled) return act(arr[0]);
  const group = mode ? '' : lineup(i);
  if (!arr.length && !group)
    return notice(
      mode ? 'Choose a glowing tile' : E.at(i) + ' · ' + (s.tiles[i].seen ? E.tileType(i) : 'Unexplored'),
    );
  sheet(E.at(i) + ' · ' + (mode == 'hack' ? 'Hack' : E.tileType(i)), group + list(arr));
}
