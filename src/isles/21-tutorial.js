// A playable first lesson. A fixed training maze, two explorers and a coach
// that spotlights one action at a time. Other taps are held back, the run is
// never saved, and leaving restores whatever game was saved before.
// Home and the menu are drawn before this file runs, so these are hoisted.
var tut = null;
function tutorialSeen() {
  try {
    return !!localStorage.getItem('labyrinth-tutorial');
  } catch {
    return true;
  }
}
// Point at the ring button once the ring is open, otherwise at the tile.
const ringTarget = (tile, type) => {
  if (!$('.ring')) return '#tap' + tile;
  const parent = `.ring .opt.parent[data-type="${type}"]`;
  return $(parent) ? parent : `.ring .opt[data-type="${type}"]`;
};
const tutorialSteps = [
  {
    title: 'Welcome, explorer',
    text: 'Lead your party to the pedestals, place a token each, then escape through the gate before the Minotaur finds you. Let’s play your first turns.',
    button: 'Let’s go',
  },
  {
    title: 'Move',
    text: 'Tap the glowing dot to move Nikos. Each action costs AP: the cyan bar at the bottom right. Nikos has 4.',
    tile: 16,
    type: 'move',
    done: () => s.players[0].pos === 16,
  },
  {
    title: 'Reveal',
    text: 'An eye marks an unexplored tile. Tap it to see what is there.',
    tile: 11,
    type: 'reveal',
    done: () => s.tiles[11].seen,
  },
  {
    title: 'A pedestal',
    text: 'You found a pedestal. Step onto it.',
    tile: 11,
    type: 'move',
    done: () => s.players[0].pos === 11,
  },
  {
    title: 'The action ring',
    text: 'Tap your own tile to open its ring, then Place token. Every explorer places one to open the gate.',
    tile: 11,
    type: 'place',
    done: () => s.tiles[11].tokens.includes(0),
  },
  {
    title: 'End the turn',
    text: 'Nikos is out of AP. End the turn. A column of the maze rotates and the Minotaur hunts.',
    target: () => '#end',
    end: true,
    done: () => s.active === 1,
  },
  {
    title: 'Up next',
    text: 'These portraits show who plays next. The bull marks each Minotaur hunt. Keep an eye on it.',
    target: () => '.who .queue',
    button: 'Got it',
  },
  {
    title: 'Search',
    text: 'Ariadne’s turn. Floor tiles can hide items. Tap her tile and Search, then Continue.',
    tile: 18,
    type: 'search',
    target: () =>
      $('#overlay.on #search-continue') ? '#overlay.on #search-continue' : ringTarget(18, 'search'),
    enter: () => {
      s.deck.item.push('Torch');
      tut.rng = E.rng;
      E.rng = () => 0.6;
    },
    done: () => s.players[1].items.includes('Torch') && !$('#overlay.on'),
    leave: () => {
      if (tut.rng) E.rng = tut.rng;
    },
  },
  {
    title: 'Your pack',
    text: 'Found items go in your Pack. Open it.',
    target: () => '#pack',
    pack: true,
    done: () => !!$('.pack-layer'),
  },
  {
    title: 'Use an item',
    text: 'A Torch lights up a tile through a wall. Found items cost 0 AP. Tap the Torch.',
    target: () => '.pack-ring .opt[data-type="torch"]',
    pack: true,
    done: () => mode === 'torch',
  },
  {
    title: 'Light it up',
    text: 'Now tap the glowing tile behind the wall.',
    tile: 13,
    type: 'torch',
    target: () => '#tap13',
    done: () => s.tiles[13].seen,
  },
  {
    title: 'More choices',
    text: 'Gold buttons hold more choices. Tap the tile beside Ariadne, then Hack, then pick an angle. Hackers rotate one tile a turn.',
    tile: 17,
    type: 'hack',
    done: () => s.hacked,
  },
  {
    title: 'You’re ready',
    text: 'Search for items, place every token, then escape through the gate. Brace, Force a crossing and the hunt are in How to play.',
    finish: true,
  },
];
function tutorialStart() {
  if (busy) return;
  closeSheet(false);
  tut = { step: 0, rng: null };
  faces.clear();
  s = E.start('Intro', [
    { role: 1, name: 'Nikos' },
    { role: 2, name: 'Ariadne' },
  ]);
  Object.assign(s, {
    chapter: null,
    daily: null,
    solo: true,
    tutorial: true,
    stream: configureRun(null, null),
  });
  // A small hand-built corner of the maze. Exits use N 1, E 2, S 4, W 8.
  s.tiles.forEach((t) =>
    Object.assign(t, { kind: 'floor', seen: false, trap: false, trapKnown: false, tokens: [] }),
  );
  const lay = (i, mask, kind = 'floor', seen = true) => Object.assign(s.tiles[i], { mask, kind, seen });
  lay(21, 1);
  lay(16, 5);
  lay(11, 6, 'pedestal', false);
  lay(18, 8);
  lay(17, 10);
  lay(13, 5, 'floor', false);
  lay(2, s.tiles[2].mask, 'gate');
  for (const i of [7, 15]) s.tiles[i].kind = 'pedestal';
  s.gate = 2;
  s.players[0].pos = 21;
  s.players[1].pos = 18;
  s.players.forEach((q) => (q.items = []));
  // The Minotaur starts in the far corner, too far to reach anyone during the lesson.
  s.monsters = [{ id: 0, pos: 0 }];
  s.column = 4;
  s.ap = 4;
  trail = [21];
  show('game');
  tutorialPaint();
  tut.timer = setInterval(tutorialTick, 220);
}
function tutorialTick() {
  if (!tut) return;
  const step = tutorialSteps[tut.step];
  if (!busy && step.done?.()) return tutorialNext();
  tutorialPaint();
}
function tutorialNext() {
  const step = tutorialSteps[tut.step];
  step.leave?.();
  tut.step++;
  tutorialSteps[tut.step]?.enter?.();
  tutorialPaint();
}
// Returns true to hold back an action the current step is not teaching.
function tutBlock(kind, value) {
  if (!tut) return false;
  const step = tutorialSteps[tut.step];
  const ok =
    (kind === 'tile' && step.tile === value) ||
    (kind === 'act' && step.type === value.type && (step.tile == null || value.tile === step.tile)) ||
    (kind === 'end' && step.end) ||
    (kind === 'pack' && step.pack);
  if (!ok) notice('Follow the glowing guide');
  return !ok;
}
function tutorialPaint() {
  if (!tut) return;
  const root = $('main'),
    step = tutorialSteps[tut.step];
  let layer = $('.coach-layer');
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'coach-layer';
    layer.innerHTML = '<div class="coach-spot"></div><div class="coach"></div>';
    root.append(layer);
  }
  const coach = layer.querySelector('.coach'),
    spot = layer.querySelector('.coach-spot');
  const key = tut.step + (step.finish ? 'f' : '');
  if (coach.dataset.step !== String(key)) {
    coach.dataset.step = key;
    coach.innerHTML = `<small class="over">Training · ${Math.min(tut.step + 1, tutorialSteps.length)} of ${tutorialSteps.length}</small>
      <h3>${step.title}</h3><p>${step.text}</p>
      <div class="coach-actions">${
        step.finish
          ? `<button class="quiet" onclick="tutorialExit(true,false)">Home</button><button class="gold" id="tutorial-real" onclick="tutorialExit(true,true)">Start a real game</button>`
          : `<button class="coach-skip" onclick="tutorialExit(false,false)">Skip tutorial</button>${step.button ? `<button class="gold" id="coach-next" onclick="tutorialNext()">${step.button}</button>` : ''}`
      }</div>`;
  }
  layer.classList.toggle('blocking', !!(step.button || step.finish));
  const selector = step.target ? step.target() : step.tile != null ? ringTarget(step.tile, step.type) : null;
  tut.selector = selector;
  const node = selector && $(selector);
  if (!node || busy) return spot.classList.remove('on');
  const scale = root.getBoundingClientRect().width / root.offsetWidth || 1,
    m = root.getBoundingClientRect(),
    r = node.getBoundingClientRect(),
    pad = 6;
  spot.classList.add('on');
  spot.classList.toggle('round', node.classList.contains('opt'));
  spot.style.cssText = `left:${(r.left - m.left) / scale - pad}px;top:${(r.top - m.top) / scale - pad}px;width:${r.width / scale + pad * 2}px;height:${r.height / scale + pad * 2}px`;
}
function tutorialExit(finished, again, where = 'home') {
  if (!tut) return;
  tutorialSteps[tut.step]?.leave?.();
  clearInterval(tut.timer);
  tut = null;
  $('.coach-layer')?.remove();
  try {
    localStorage.setItem('labyrinth-tutorial', finished ? 'done' : 'skipped');
  } catch {}
  // Bring back whatever run was saved before the lesson, untouched.
  s = null;
  restore();
  show(where);
  if (again) setup();
}
