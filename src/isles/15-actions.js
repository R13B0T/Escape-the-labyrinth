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
  if (type == 'pack') return packOpen();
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
  if (busy || tutBlock('tile', i)) return;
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
