// Read the active profile. This also covers legacy Expert saves and chapter modifiers.
function huntBriefing(opening = false) {
  if (!s || busy || s.hold) return;
  const rules = E.mode();
  const title = s.daily ? 'Daily maze' : s.chapter != null ? chapters[s.chapter][0] : s.mode;
  const context = title === s.mode ? s.mode : title + ' · ' + s.mode;
  const timing = rules.roundHunt ? 'After the last turn each round' : 'After every explorer’s turn';
  let lines;
  if (rules.charge) {
    lines = [
      ['Charge', 'Minotaurs charge any distance down a clear, straight, revealed corridor.'],
      [
        'Track',
        'Otherwise it pursues the nearest standing explorer within ' +
          rules.huntRange +
          ' tiles, moving 1–3 steps.',
      ],
      [
        'Roam',
        rules.noise || E.tuning.noise
          ? 'No target? It follows the loudest noise this round, or roams if all is quiet.'
          : 'With no target in range, it roams or stays put.',
      ],
    ];
  } else if (rules.pursuit) {
    lines = [
      ['Track', 'If the nearest standing explorer is 3 tiles away, it moves one step closer.'],
      ['Pursue', 'Within 2 tiles, it moves 1–3 steps. Walls won’t stop it.'],
      [
        'Roam',
        E.tuning.noise
          ? 'With no target in range, hunters follow the loudest noise this round.'
          : 'With no target in range, it roams or stays put.',
      ],
    ];
  } else {
    lines = [
      ['Roam', 'It moves one tile in a random direction or stays put.'],
      ['Hunt', 'End your turn next to it and it may step onto your tile, even through a wall.'],
    ];
  }
  sheet(
    'The hunt',
    `<div class="hunt-art"><div class="over">${context}</div><strong>${timing}</strong></div>
 ${opening ? '' : `<div class="hunt-locations">${s.monsters.map((m) => `<span>${m.id ? '<i class="roamer-mark"></i>' : icon('bull', 17)}${m.id ? 'Roamer' : 'Large'} · ${E.at(m.pos)}</span>`).join('')}</div>`}
 ${s.chapter != null ? ruleLine(s.chapter) : regalia[s.modifier] ? '<p>'+regalia[s.modifier].rule+' · '+regalia[s.modifier].text+'</p>' : ''}
 <div class="hunt-lines">${lines.map(([name, body]) => `<div><strong>${name}</strong><span>${body}</span></div>`).join('')}</div>
 <div class="enrage">${icon('bull', 21)}${E.tuning.packEnrage ? 'Once the gate opens, every Minotaur moves twice per hunt.' : 'Once the gate opens, the large Minotaur moves twice per hunt.'}</div>
 <button class="gold" id="begin-hunt" onclick="closeSheet()">${opening ? 'Begin turn' : 'Back to board'}</button>
 <button class="quiet explain" onclick="guide()">How to play</button>`,
  );
  const panel = $('.sheet');
  panel.classList.add('brief');

  panel.setAttribute('aria-label', 'Minotaur movement');
  $('#begin-hunt').focus({ preventScroll: true });
}
function guide() {
  if (busy) return;
  const playing = !!$('.game.on') && s;
  const target = playing ? 'Secure ' + s.players.length + ' pedestals' : 'Secure the pedestals';
  const goal = playing ? '' : 'One per explorer. ';
  const start = playing ? 'By round ' + E.mode().rounds + ', get' : 'Get';
  const way = `<div class="learn-route"><i>${icon('sense', 15)}</i><i></i></div>`;
  const steps = [
    [way, 'Explore', 'Tap an eye to reveal a tile or a glowing dot to move. Each costs 1 AP.'],
    [shrine(true), target, goal + 'Place a token from each of two different explorers.'],
    [gate(), 'Escape', start + ' at least one explorer to the open gate and spend 1 AP to leave.'],
  ];
  sheet(
    'How to play',
    `<div class="steps">${steps.map(([pic, title, text]) => `<div class="lesson"><div class="sample">${pic}</div><div><strong>${title}</strong><p>${text}</p></div></div>`).join('')}</div>
 <p class="tip">Search a corridor once. Use your Pack for items and token recall.</p>
 ${playing ? row(icon('bull') + 'The hunt', 'huntBriefing()', s.mode) : ''}
 ${row(icon('scroll') + 'Action guide', 'actionReference()', 'AP costs')}
 ${playing ? '' : row(icon('compass') + 'Play the tutorial', 'tutorialStart()', 'Guided')}
 <button class="gold" id="guide-close" onclick="closeSheet()">${playing ? 'Back to board' : 'Got it'}</button>`,
  );
  $('.sheet').classList.add('quick-start');
}
function actionReference() {
  const playing = !!$('.game.on') && s;
  const rules = playing ? E.mode() : null;
  const current = playing
    ? `<h3>${labelRun()} · ${rules.rounds} rounds</h3><p>Tremors from round ${rules.collapseFrom}. ${E.trapsHidden() ? 'Traps are hidden.' : 'Traps are visible.'} ${chapters[s.chapter]?.[2] || regalia[s.modifier]?.text || ''}</p>
 <details><summary>Minotaur movement rolls</summary><p>${esc(E.minotaurRule())}</p></details>`
    : '';
  sheet(
    'Action guide',
    row('How to play', 'guide()', 'Back') +
      current +
      Object.values(actionGuide)
        .map(
          ([id, name, cost, body]) =>
            `<details><summary>${name} · ${playing && id === 'force' && E.tuning.field === 'ice' ? '2 AP from ice, otherwise 3 AP' : cost}</summary><p>${body}</p></details>`,
        )
        .join(''),
  );
}
