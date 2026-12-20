const $ = (q) => document.querySelector(q),
  E = LabyrinthEngine,
  board = $('#board'),
  imgs = [
    '@fig1.webp@',
    '@fig2.webp@',
    '@fig0.webp@',
    '@fourth.webp@',
    '@fig3.webp@',
    '@model0.webp@',
    '@model1.webp@',
    '@model2.webp@',
    '@model3.webp@',
    '@model4.webp@',
    '@model5.webp@',
    '@model6.webp@',
    '@model7.webp@',
    '@rogue.webp@',
  ];
// The same colour follows the explorer's outfit regardless of seat or turn.
const roleColours = [
  '#e13e89',
  '#53da7c',
  '#2f7dff',
  '#13cfbe',
  '#d88947',
  '#ffd13b',
  '#d487ff',
  '#bada3e',
  '#ff4840',
  '#b9545a',
  '#f4efe2',
  '#9458ee',
  '#ff7825',
];
const ownerColour = (id) => roleColours[s.players[id].role];
// Indexed by role, independent of turn order and token colour.
const roleModels = [9, 5, 7, 0, 6, 1, 8, 10, 2, 11, 12, 3, 13];
const roleArt = (role) => imgs[roleModels[role]];
const figureFor = (seat) => (seat === 4 ? 4 : roleModels[s.players[seat].role]);
const paths = {
  key: 'M9 14a6 6 0 1 1 4 2L7 22H2V17L5 14H9ZM16 6a1.6 1.6 0 1 0 .01 3.2A1.6 1.6 0 0 0 16 6Z',
  sun: 'M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6.5 6.5M17.5 17.5L19 19M19 5L17.5 6.5M6.5 17.5L5 19M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12Z',
  frost:
    'M12 2V22M9 4L12 7L15 4M9 20L12 17L15 20M3 7L21 17M3 17L21 7M3 11L7 9L6 5M18 19L17 15L21 13M3 13L7 15L6 19M18 5L17 9L21 11',
  vine: 'M3 21L18 6M6 18Q1 5 21 3Q20 22 6 18ZM11 13V9M11 13H16',
  bolt: 'M14 2L4 14H11L9 22L20 9H13Z',
  moon: 'M20 15A9 9 0 1 1 9 3Q6 17 20 15Z',
  waves: 'M2 6Q5 2 9 6T16 6T22 6M2 12Q5 8 9 12T16 12T22 12M2 18Q5 14 9 18T16 18T22 18',
  fire: 'M12 22C2 21 3 11 7 8Q7 12 10 13Q8 7 14 2Q13 6 18 10C23 17 18 22 12 22ZM12 21Q8 19 13 14Q18 21 12 21Z',
  shield: 'M12 2L21 5V11Q21 18 12 22Q3 18 3 11V5ZM8 11L11 14L16 8',
  brace: 'M4 4V20M20 4V20M2 8H22M2 16H22M4 16L12 8L20 16',
  book: 'M12 6Q7 2 2 5V20Q7 17 12 21Q17 17 22 20V5Q17 2 12 6V21',
  share: 'M8 9H4V22H20V9H16M12 15V2M7 7L12 2L17 7',
  menu: 'M3 6H21M3 12H17M3 18H21',
  forward: 'M8 5L15 12L8 19',
  back: 'M20 12H4L11 5M4 12L11 19',
  scroll:
    'M6 3H20Q23 3 22 8H18M20 3Q18 3 18 6V18Q18 21 15 21H5M6 3Q4 3 4 6V16M14 16H2Q2 21 5 21M14 16Q14 21 15 21M8 8H14M8 12H13',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15L22 22M7 10q0-3 3-3',
  pack: 'M8 5Q8 1 12 1T16 5M4 11L3 19Q3 22 7 22H17Q21 22 21 19L20 11M4 6L3 10L10 13H14L21 10L20 6Q12 3 4 6M10 11H14V16H10ZM7 12V17M17 12V17',
  hack: 'M3 10A9 9 0 0 1 19 6L21 9M21 4V9H16M21 14A9 9 0 0 1 5 18L3 15M3 20V15H8M12 8L16 12L12 16L8 12Z',
  heal: 'M9 2H15V9H22V15H15V22H9V15H2V9H9Z',
  sense: 'M1 12Q12-4 23 12Q12 28 1 12M16 12A4 4 0 1 1 8 12A4 4 0 0 1 16 12M12 1V3M12 21V23',
  compass: 'M22 12A10 10 0 1 1 2 12A10 10 0 0 1 22 12M17 7L14 14L7 17L10 10ZM10 10L14 14',
  bull: 'M9 8Q1 8 1 2Q0 10 6 11L7 16L9 21H15L17 16L18 11Q24 10 23 2Q23 8 15 8Q12 5 9 8ZM9 12L10 13M15 12L14 13M10 18H14',
  place: 'M12 1L19 8L12 15L5 8ZM4 13V17H20V13M2 21H22',
  close: 'M5 5L19 19M5 19L19 5',
  left: 'M7 2L2 7L7 12M2 7H13A7 7 0 1 1 13 21H8',
  right: 'M17 2L22 7L17 12M22 7H11A7 7 0 1 0 11 21H16',
  escape: 'M4 22V9A8 8 0 0 1 20 9V22M8 22V10A4 4 0 0 1 16 10V22M1 22H23',
  gem: 'M12 2L20 12L12 22L4 12Z',
  heart: 'M12 21 3 12C-2 5 7 0 12 6C17 0 26 5 21 12Z',
  lock: 'M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10',
  fist: 'M6 12V8.5a2 2 0 0 1 4 0V8a2 2 0 0 1 4 0a2 2 0 0 1 4 0V9a2 2 0 0 1 4 0V14Q22 21 15 21H12Q6 21 6 15M10 8.5V12M14 8V12M18 9V12M6 12.5H10.5Q13 12.5 13 15M2 9H4M1.5 13H4M2 17H4.5',
  recall: 'M12 9L17 14L12 19L7 14ZM4 17V20H20V17M2 23H22M12 1V6M9 3.5L12 1L15 3.5',
  halfturn: 'M4 16A8 8 0 0 1 20 16M20 16L16.5 13M20 16L22.5 12.5',
  // Clockwise turns drawn from 12 o'clock: a quarter, a half and three quarters.
  turn1: 'M12 4A8 8 0 0 1 20 12M20 12L16.8 9.6M20 12L22.6 8.8M12 2.5V5.5',
  turn2: 'M12 4A8 8 0 0 1 12 20M12 20L14.8 17M12 20L15.4 22.2M12 2.5V5.5',
  turn3: 'M12 4A8 8 0 1 1 4 12M4 12L1.4 15.2M4 12L7.2 14.4M12 2.5V5.5',
  mark: 'M12 1L22 6V16L12 23L2 16V6ZM7 16L5 15V8L12 4.5L19 8V14.5L12 19L9 17V10L12 8.5L15 10V13L12 15V12',
};
function icon(id, w = 22, fill = 'none') {
  return (
    '<svg viewBox="0 0 24 24" width="' +
    w +
    '" height="' +
    w +
    '" fill="' +
    fill +
    '" stroke="currentColor" stroke-width="' +
    (id == 'mark' ? 1.28 : 1.55) +
    '" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    paths[id] +
    '"/></svg>'
  );
}
document
  .querySelectorAll('[data-icon]')
  .forEach((b) => b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon)));
$('.mark').innerHTML = icon('mark', 42);
// Restrict the orientation preference to phones. In particular, keep the
// landscape workspace on iPads, even when they have a narrow browser window.
const portraitKey = 'labyrinth-phone-portrait';
let portraitLock = true;
try {
  portraitLock = localStorage.getItem(portraitKey) !== 'off';
} catch {}
function phoneScreen() {
  const ua = navigator.userAgent;
  if (/iPad|Tablet/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))
    return false;
  const shortSide = Math.min(screen.width, screen.height);
  return (
    /iPhone|iPod|Android.*Mobile/i.test(ua) ||
    (navigator.maxTouchPoints > 0 &&
      shortSide > 0 &&
      shortSide < 560 &&
      matchMedia('(pointer: coarse)').matches)
  );
}
async function requestPortrait() {
  if (!portraitLock || !phoneScreen() || !screen.orientation?.lock) return;
  try {
    await screen.orientation.lock('portrait-primary');
  } catch {
    // Safari and non-fullscreen tabs can reject a native lock. The game
    // surface still stays upright using the inverse device angle below.
  }
}
function togglePortrait() {
  portraitLock = !portraitLock;
  preference(portraitKey, portraitLock);
  if (portraitLock) requestPortrait();
  else {
    try {
      screen.orientation?.unlock?.();
    } catch {}
  }
  resize();
  menu();
}
function resize() {
  const vw = document.documentElement.clientWidth,
    vh = document.documentElement.clientHeight;
  const lockedPhone = phoneScreen() && portraitLock;
  // A keyboard can shrink a portrait viewport without rotating the device.
  const nativeAngle = screen.orientation?.angle;
  const angle = Math.abs(nativeAngle) % 180 === 90 ? nativeAngle : (window.orientation ?? nativeAngle);
  const sideways =
    lockedPhone && vw > vh && (angle == null || Math.abs(angle) % 180 === 90 || screen.width > screen.height);
  const rotation = sideways ? (angle === 270 || angle === -90 ? 90 : -90) : 0;
  const w = sideways ? vh : vw,
    v = sideways ? vw : vh;
  const wide = !lockedPhone && w >= 740 && w > v && v >= 480,
    k = wide ? Math.min(w / 774, v / 540) : Math.min(w / 400, v / 700),
    width = wide ? Math.min(w / k, 1000) : 400,
    h = Math.min(v / k, wide ? 635 : 929);
  const side = Math.min(385, Math.max(334, width * 0.41));
  const boardScale = Math.min(1.16, (width - side - 46) / 380);
  const main = $('main');
  main.classList.toggle('wide', wide);
  main.style.cssText = `--board-scale:${boardScale};--side:${side}px;width:${width}px;height:${h}px;
    transform:translate(${vw / 2}px,${vh / 2}px) rotate(${rotation}deg) scale(${k}) translate(-50%,-50%)`;
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);
screen.orientation?.addEventListener?.('change', resize);
window.addEventListener('load', resize);
window.addEventListener('pageshow', requestPortrait);
document.addEventListener('pointerdown', requestPortrait, { once: true });
resize();
for (let s of document.querySelectorAll('section'))
  s.insertAdjacentHTML(
    'beforeend',
    '<div class="rain">' +
      Array.from(
        { length: 35 },
        (_, i) =>
          '<i style="top:' +
          (20 + Math.random() * 65) +
          '%;left:' +
          Math.random() * 100 +
          '%;animation-delay:-' +
          Math.random() * 6 +
          's"></i>',
      ).join('') +
      '</div>',
  );
const roman = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
  'XIII',
  'XIV',
  'XV',
  'XVI',
  'XVII',
  'XVIII',
  'XIX',
  'XX',
  'XXI',
  'XXII',
  'XXIII',
  'XXIV',
  'XXV',
  'XXVI',
  'XXVII',
  'XXVIII',
  'XXIX',
  'XXX',
  'XXXI',
  'XXXII',
];
const islandMap = document.createElement('div');
islandMap.className = 'island-map';
$('.map').prepend(islandMap);
islandMap.append($('.map .art'));
// Percentage coordinates on each hand-placed route.
const regions = [
  {
    name: 'Crete',
    start: 0,
    stops: [
      [28, 68],
      [73, 56],
      [24, 43],
      [77, 35],
      [33, 24],
      [63, 12],
    ],
  },
  {
    name: 'Wild Isles',
    start: 6,
    stops: [
      [70, 64],
      [32, 50],
      [73, 39],
      [24, 26],
      [60, 15],
    ],
  },
  {
    name: 'Outer Sea',
    start: 11,
    stops: [
      [29, 65],
      [71, 51],
      [29, 38],
      [79, 27],
      [45, 15],
    ],
  },
  {
    name: 'Crown Sea',
    start: 16,
    stops: [
      [28, 65],
      [73, 48],
      [31, 34],
      [73, 19],
    ],
  },
  {
    name: 'Ember Coast',
    start: 20,
    stops: [
      [70, 64],
      [32, 50],
      [73, 39],
      [24, 26],
    ],
  },
  {
    name: 'Jade Isles',
    start: 24,
    stops: [
      [71, 65],
      [29, 51],
      [71, 38],
      [21, 27],
    ],
  },
  {
    name: 'Star Sea',
    start: 28,
    stops: [
      [30, 64],
      [68, 50],
      [27, 39],
      [76, 26],
    ],
  },
];
function browseRegion(index) {
  const { start, stops } = regions[index];
  isle(Math.max(start, Math.min(nextChapter(), start + stops.length - 1)));
}
function drawRegion(index) {
  const region = regions[index];
  const { stops } = region;
  const end = region.start + stops.length;
  if (islandMap.dataset.region === String(index)) return;
  islandMap.dataset.region = index;
  let path = 'M' + stops[0].join(' ');
  for (let j = 1; j < stops.length; j++) {
    const [x, y] = stops[j],
      [u, v] = stops[j - 1];
    path += `C${u} ${(y + v) / 2} ${x} ${(y + v) / 2} ${x} ${y}`;
  }
  islandMap.querySelectorAll('.pin,.route').forEach((node) => node.remove());
  islandMap.insertAdjacentHTML(
    'beforeend',
    `<svg class="route" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${path}" fill="none" stroke="#ffda98" stroke-width="1.05"/><path d="${path}" fill="none" stroke="#c84220" stroke-width=".62"/></svg>` +
      stops
        .map(
          ([x, y], j) =>
            `<button class="pin" data-chapter="${j + region.start}" style="left:${x}%;--latitude:${y}%;top:${6 + y * 0.8}%" onclick="isle(${j + region.start})"></button>`,
        )
        .join(''),
  );
  $('.map .nav h2').innerHTML =
    `<button aria-label="Previous region" ${index ? '' : 'disabled'} onclick="browseRegion(${index - 1})">${icon('forward', 20)}</button>
    <span>${region.name}<small>${roman[region.start]} – ${roman[end - 1]}</small></span>
    <button aria-label="Next region" ${index === regions.length - 1 ? 'disabled' : ''} onclick="browseRegion(${index + 1})">${icon('forward', 20)}</button>`;
}
function sheet(title, body) {
  if (busy) return;
  if (typeof ringClose === 'function' && board) ringClose(), packClose();
  let o = $('#overlay');
  o.innerHTML =
    '<div class="sheet" role="dialog"><button class="x" aria-label="Close" onclick="closeSheet()">' +
    icon('close') +
    '</button><h2>' +
    title +
    '</h2>' +
    body +
    '</div>';
  o.classList.add('on');
  $('.sheet').scrollTop = 0;
}
function closeSheet(begin = true) {
  if (begin && s?.daily && $('.game.on') && $('#overlay.on')) startClock();
  $('#overlay').classList.remove('on');
}
function row(label, action, detail = '', off = false) {
  return (
    '<button class="row" onclick="' +
    action +
    '" ' +
    (off ? 'disabled' : '') +
    '>' +
    label +
    '<span>' +
    detail +
    '</span></button>'
  );
}
function list(arr) {
  return arr
    .map((a) => row(esc(a.label), 'act(known[' + known.indexOf(a) + '])', a.price, a.disabled))
    .join('');
}
const esc = (str) =>
  String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
let s,
  busy = false,
  trail = [],
  mode = '',
  toastTimer,
  inspect = false,
  quick = true,
  fast = false;
const { roles, round } = E;
