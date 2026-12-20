// Save the resolved outcome so a reload never repeats a roll or applies damage twice.
function trapOutcome(trap, events) {
  const { focusTile: tile, spawn, title } = trap;
  const explorer = trap.explorer ?? s.active;
  const dodge = events.find((e) => e.kind === 'Trap dodge roll');
  const attacks = events.filter((e) => e.kind === 'Minotaur attack');
  return {
    tile,
    spawn,
    title,
    explorer,
    hit: dodge && { dodged: dodge.dodged, damage: dodge.damage },
    extraHit: attacks.reduce((total, e) => total + e.damage, 0),
    attacked: attacks.length > 0,
    knocked: !!spawn && events.some((e) => e.kind === 'Pedestal'),
  };
}

function showTrap({ tile, spawn, explorer, hit, title, extraHit, attacked, knocked }) {
  const player = s.players[explorer];
  const bar = $('.hunt');
  bar.classList.remove('msg', 'long');
  bar.classList.add('alarm');

  let result, detail;
  if (spawn) {
    result = 'New Minotaur at ' + E.at(spawn.pos);
    detail = knocked
      ? 'Roamer knocked a token loose'
      : 'Roamer · ' + s.monsters.length + ' Minotaurs in play';
  } else if (hit) {
    result = hit.dodged ? 'Dodged!' : hit.damage ? 'Lost ' + hit.damage + ' HP' : 'Trap hit';
    detail =
      title +
      ' · ' +
      (hit.dodged
        ? 'No trap damage'
        : attacked
          ? 'Trap damage'
          : player.hp
            ? player.hp + '/5 HP left'
            : player.lost
              ? 'Explorer lost'
              : 'Downed');
  } else {
    result = 'No new Minotaur';
    detail = 'Maze already at its limit';
  }
  if (attacked) {
    detail +=
      ' · ' +
      (extraHit
        ? 'Minotaur hit for ' + extraHit + ' HP'
        : player.lost
          ? 'Explorer lost'
          : 'No HP lost to Minotaur');
    if (extraHit && !player.hp) detail += player.lost ? ' · Lost' : ' · Downed';
  }
  const reaction = spawn ? 'summon' : !hit ? 'limit' : hit.dodged ? 'dodge' : 'impact';
  const caption = spawn ? 'Roamer at ' + E.at(spawn.pos) : hit?.damage ? '−' + hit.damage + ' HP' : result;
  const rocks = title === 'Falling Stones' ? '<i class="rockfall"></i>' : '';
  bar.innerHTML = `<div class="trap-scene ${reaction}" aria-hidden="true">
    ${trapEmblem()}${rocks}<img alt="" src="${spawn || !hit ? bullArt() : playArt(player.role)}"></div>
    <div class="trap-caption"><small>Trap at ${E.at(tile)} · ${esc(player.name)}</small><strong>${caption}</strong></div>`;
  bar.setAttribute('aria-label', `Trap at ${E.at(tile)} · ${player.name} · ${result}`);
  $('.dock').innerHTML = `<div class="trap-result">
    <div class="bust${spawn ? ' roamer' : ''}"><img src="${hit ? playArt(player.role) : bullArt()}" alt=""></div>
    <div id="trap-summary"><h2>${esc(result)}</h2><small>${spawn ? '<i class="roamer-mark"></i>' : ''}${esc(detail)}</small></div>
  </div><button class="gold" id="accept-trap" aria-describedby="trap-summary" onclick="acceptTrap()">Accept result</button>`;
  $('#accept-trap').focus({ preventScroll: true });
  $('#tile' + tile)?.classList.add('sprung');
  if (!fast && hit) {
    const frames = hit.dodged
      ? [{ translate: '0 0' }, { translate: '5px -10px' }, { translate: '0 0' }]
      : [{ filter: 'none' }, { filter: 'brightness(1.6) drop-shadow(0 0 8px red)' }, { filter: 'none' }];
    $('#p' + explorer)?.animate(frames, { delay: 180, duration: 470, easing: 'ease-out' });
  }
  foley('danger');
  if (spawn) {
    $('#tile' + spawn.pos)?.classList.add('arrival');
    foley('danger', 0.29);
    if (!fast)
      $('#m' + spawn.id)?.animate(
        [
          { opacity: 0.2, translate: '0 6px' },
          { opacity: 1, filter: 'brightness(2) drop-shadow(0 0 10px #efadff)', offset: 0.5 },
          { opacity: 1, filter: 'brightness(1)' },
        ],
        { duration: 800, easing: 'ease-out' },
      );
  }
}

async function acceptTrap() {
  if (busy || !s.trapResult) return;
  delete s.trapResult;
  save();
  if (running() && !E.inMaze(E.player())) return finishTurn();
  render();
}
