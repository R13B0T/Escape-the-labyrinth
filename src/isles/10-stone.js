const cx = (i) => (i % 5) * 76,
  cy = (i) => Math.floor(i / 5) * 76;
function el(cls, i, html = '', tag = 'div') {
  let a = document.createElement(tag);
  a.className = cls;
  a.style.left = cx(i) + 'px';
  a.style.top = cy(i) + 'px';
  a.innerHTML = html;
  board.append(a);
  return a;
}
// Atlas cell zero is hidden. Other cells are indexed by the engine's NESW bitmask.
function stone(i, mask, hidden) {
  const face = document.createElement('div'),
    k = hidden ? 0 : mask;
  face.className = 'stone';
  face.style.backgroundPosition = ((k % 4) * 100) / 3 + '% ' + (Math.floor(k / 4) * 100) / 3 + '%';
  return face;
}
function shrine(full) {
  let glow = full ? '#ffb635' : '#ff772c';
  return (
    '<svg viewBox="0 0 60 64" width="52" style="filter:drop-shadow(0 3px 2px #271406ae)"><path fill="#3f2d21" stroke="#e5b25d" stroke-width="2" d="M7 54V48L18 41V32H13V26H47V32H42V41L53 48V54Z"/><path fill="#c48a3e" d="M17 32H41V38H17ZM9 49H51V52H9Z"/><path fill="#fff1af" d="M13 26L19 21H41L47 26ZM9 47L19 42H41L51 47Z"/><path fill="#885729" stroke="#ffffd4" d="M30 0L41 14L30 30L19 14Z" style="filter:drop-shadow(0 0 5px ' +
    glow +
    ')"/><path fill="' +
    (full ? '#ffb019' : '#85321a') +
    '" stroke="#ffd470" d="M30 2L40 14L30 27L20 14Z"/><path fill="' +
    (full ? '#ffffaf' : '#ffa34d') +
    '" d="M30 2V14H20ZM30 14H40L30 27Z"/></svg>'
  );
}
function gate() {
  return (
    '<svg viewBox="0 0 60 64" width="57" style="filter:drop-shadow(0 3px 2px #221609)"><path fill="#1b292c" stroke="#845620" stroke-width="2" d="M7 53V19L30 5L53 19V53Z"/><path d="M17 52V32A13 13 0 1 1 43 32V52" stroke="#ffce76" stroke-width="3" fill="' +
    (s?.openTurn ? '#87ffff' : '#176463') +
    '"/><path d="M22 51V23M30 51V20M38 51V23" stroke="' +
    (s?.openTurn ? 'none' : '#0a2225') +
    '" stroke-width="4"/><path fill="#ffd789" stroke="#885520" stroke-width="2" d="M9 51V22H15V51ZM45 51V22H51V51ZM3 20L30 2L57 20ZM2 56V50H58V56Z"/><path fill="#af3a14" d="M30 6L36 13L30 21L24 13Z"/></svg>'
  );
}

// A bronze pressure plate with three gilded spikes, shared by the warning and the board.
function trapEmblem() {
  return `<svg class="trap-emblem" aria-hidden="true" viewBox="0 0 48 44" width="26" height="24">
    <path fill="#5b2716" stroke="#361909" stroke-width="3" d="M3 16 24 2l21 14v20l-5 5H8l-5-5Z"/>
    <path fill="#8b1c0b" stroke="#f0b861" stroke-width="2.5" d="M4 16 24 3l20 13v16H4Z"/>
    <path fill="#d33b0e" d="m6 30 18-19 18 19Z"/>
    <path fill="#32110a" stroke="#42160c" stroke-width="3" d="m6 32 5-16 6 16 7-25 7 25 6-16 5 16Z"/>
    <path fill="#fff1b0" d="m6 32 5-16 6 16 7-25 7 25 6-16 5 16Z"/>
    <path fill="#c17b32" d="M11 16v16h6Zm13-9v25h7Zm13 9v16h5Z"/>
    <path fill="#9b5324" stroke="#ffcd72" stroke-width="2" d="M3 31h42l-5 8H8Z"/>
    <path fill="#fff1ad" d="M3 30h42l-3 4H6Z"/>
    <path fill="#bd2609" stroke="#ffcd72" stroke-width="1.5" d="m24 29 5 6-5 7-5-7Z"/>
  </svg>`;
}
