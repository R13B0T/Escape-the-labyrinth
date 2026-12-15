// Each tile holds up to four explorers and three Minotaurs. Use the same
// layout for the settled board and each intermediate step of a hunt.
const rowsByCount = [[], [1], [2], [2, 1], [2, 2], [3, 2], [3, 3], [2, 3, 2]];
const singleScale = 0.64;
const faces = new Map();
const defaultDirection = [-1, 1, 1, -1, -1, ...Array(9).fill(1)];
function facePawn(node, direction) {
  const base = defaultDirection[+node.dataset.figure];
  node.querySelector('img').style.transform = direction === base ? 'none' : 'scaleX(-1)';
  faces.set(node.id, direction);
}
function placeParty(tile, traveller = null, duration = 0) {
  const peers = [...board.querySelectorAll('.pawn[data-square="' + tile + '"]')];
  const n = peers.length;
  const altar = s.tiles[tile].seen && s.tiles[tile].kind === 'pedestal';
  const landmark = $('#deco' + tile);
  if (landmark) landmark.classList.toggle('occupied', n > 0);
  if (!n) return;
  const rows = rowsByCount[n];
  // Reserve the front slot for the active explorer on a crowded square.
  if (n > 2)
    peers.sort((a, b) => Number(a.classList.contains('active')) - Number(b.classList.contains('active')));
  const size = [0, singleScale, 0.48, 0.41, 0.38, 0.33, 0.31, 0.28][n];
  const targetSize = altar ? size * 0.92 : size;
  let k = 0;
  rows.forEach((count, r) => {
    for (let j = 0; j < count; j++) {
      const pawn = peers[k++];
      const x = (j - (count - 1) / 2) * (count === 3 ? 22 : 31);
      const y = (r - (rows.length - 1) / 2) * (rows.length === 3 ? 20 : altar ? 25 : 28) + (altar ? -7 : 0);
      const to = `translate3d(${cx(tile) + x}px,${cy(tile) + y}px,0) scale(${targetSize})`;
      const from = pawn.style.transform;
      pawn.classList.toggle('shared', n > 1);
      pawn.style.zIndex = 9 + r;
      if (pawn !== traveller && duration && !fast && from && from !== to) {
        pawn.animate([{ transform: from }, { transform: to }], {
          duration: duration * 0.75,
          easing: 'ease-in-out',
        });
      }
      pawn.style.transform = to;
    }
  });
}
function renderParty() {
  const units = s.players.flatMap((q, j) => (E.inMaze(q) ? [{ i: q.pos, id: 'p' + j, img: j }] : []));
  for (const m of s.monsters) units.push({ i: m.pos, id: 'm' + m.id, img: 4, roamer: m.id !== 0 });
  for (const u of units) {
    const active = u.img === (s.control ?? s.active),
      bull = u.img === 4;
    const a = el(
      'pawn' + (active ? ' active' : '') + (bull ? ' bull' : ''),
      0,
      `<img alt="" draggable="false" src="${imgs[figureFor(u.img)]}">${active ? '<svg class="pointer" width="26" height="19"><path fill="#ffce56" stroke="#fff8b5" stroke-width="1.5" d="M2 3L13 7L24 3L13 16Z"/></svg>' : ''}`,
    );
    if (u.roamer) {
      a.classList.add('roamer');
      a.insertAdjacentHTML('beforeend', '<i class="roamer-mark"></i>');
    }
    a.id = u.id;
    a.dataset.figure = figureFor(u.img);
    a.dataset.square = u.i;
    a.style.setProperty('--owner', bull ? '#e45725' : ownerColour(u.img));
    if (!bull && !s.players[u.img].hp) a.classList.add('down');
    facePawn(a, faces.get(u.id) ?? defaultDirection[a.dataset.figure]);
  }
  for (const i of new Set(units.map((u) => u.i))) placeParty(i);
}
function occupants(i) {
  const list = [];
  s.players.forEach((q, j) => {
    if (E.inMaze(q) && q.pos === i)
      list.push({
        img: j,
        name: q.name,
        detail: roles[q.role][0] + ' · ' + (q.hp ? q.hp + ' HP' : 'Down'),
        active: j === (s.control ?? s.active),
      });
  });
  for (const m of s.monsters) if (m.pos === i) list.push({ img: 4, name: E.monsterName(m), detail: E.at(i) });
  return list;
}
function lineup(i) {
  const people = occupants(i);
  if (people.length < 2) return '';
  return (
    '<div class="lineup">' +
    people
      .map(
        (q) =>
          `<div class="member ${q.active ? 'current' : ''}" style="--owner:${q.img === 4 ? '#ff9852' : ownerColour(q.img)}"><img src="${imgs[figureFor(q.img)]}" alt=""><div>${esc(q.name)}<small>${q.detail}</small></div></div>`,
      )
      .join('') +
    '</div>'
  );
}

// The wide layout keeps the current team and escape objective beside the maze.
function partyPanel() {
  return `<div class="roster-title"><span class="over">The party</span><span>${s.openTurn ? 'Open gate' : 'Gate'} · ${E.at(s.gate)}</span></div>
    ${s.players
      .map(
        (q, j) => `<div class="crew-row ${j === s.active ? 'current' : ''}" style="--seat:${ownerColour(j)}">
      <img src="${roleArt(q.role)}" alt="">
      <div><strong>${esc(q.name)}</strong><small>${roles[q.role][0]}</small></div>
      <span>${q.escaped ? 'Escaped' : q.lost ? 'Lost' : E.at(q.pos)}</span>
      <span>${E.inMaze(q) ? q.hp + ' ' + icon('heart', 13, 'currentColor') : ''}</span>
      <span>${E.inMaze(q) ? [0, 1].map((n) => `<i class="gem ${n < E.available(j) ? 'held' : ''}"></i>`).join('') : ''}</span>
    </div>`,
      )
      .join('')}`;
}
