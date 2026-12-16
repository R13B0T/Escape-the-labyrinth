function pack() {
  let m = {
      Pick: 'pick',
      'Trap Disabler': 'disable-item',
      Torch: 'torch',
      Repellent: 'repellent',
      Medpac: 'medpac',
      'Rotate Tile': 'rotate-item',
    },
    p = E.actor();
  let items = [...new Set(p.items)]
    .map((name) => {
      let type = m[name],
        action = known.find((a) => a.type == type && !a.disabled);
      const copies = p.items.filter((i) => i === name).length;
      return (
        row(
          name + (copies > 1 ? ' ×' + copies : ''),
          "chooseAction('" + type + "')",
          action ? action.price : 'Unavailable',
          !action,
        ) +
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
      E.available(s.control ?? s.active) +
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
function secureButton(options) {
  const [first] = options;
  const cost = Math.min(...options.map((a) => a.cost));
  const clear = E.monstersAt(first.tile).length > 0;
  const only = options.length === 1;
  const title = only ? 'Secure with ' + esc(s.players[first.partner].name) : 'Secure together';
  const price =
    only && !first.banked
      ? first.price
      : (options.some((a) => a.cost !== cost) ? 'From ' : '') + cost + ' AP';
  const hint = clear ? 'Clear Minotaur' : first.banked && only ? first.banked + ' AP banked' : '';
  return `<button id="secure" class="secure-team" onclick="secureTogether()" ${options.every((a) => a.disabled) ? 'disabled' : ''}>
    <span class="partners">${options.map((a) => `<img alt="" src="${roleArt(s.players[a.partner].role)}" style="border-color:${ownerColour(a.partner)}">`).join('')}</span>
    <span class="team-label">${title}${hint ? `<small>${hint}</small>` : ''}</span>
    <b>${price}</b>${icon('forward', 18)}</button>`;
}
function secureTogether() {
  if (busy || mode || s.hold) return;
  const actions = known.filter((a) => a.type === 'secure');
  if (!actions.length) return;
  const [first] = actions;
  // A single affordable partnership takes one tap. Show all costs before
  // banking AP or clearing a Minotaur, and let the player pick among partners.
  if (actions.length === 1 && first.cost <= s.ap && !E.monstersAt(first.tile).length) return act(first);
  sheet('Secure together', list(actions));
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
  if (type === 'role') return sheet(roles[E.player().role][0], '<p>' + roles[E.player().role][1] + '</p>');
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
