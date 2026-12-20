// Each four-stop route awards a set for regular games.
const regalia = [
  {
    name: 'Glacier',
    rule: 'Ice bridges',
    text: 'Forced crossings become permanent passages.',
    tuning: { permanentForce: true },
    ink: '#1a477f',
    light: '#88dded',
    crest: 'M49 76 13 63 1 28 22 44 15 5 36 34 40 15Z M10 41 30 57 26 31 44 64Z',
  },
  {
    name: 'Firebird',
    rule: 'Repellent kit',
    text: 'Each explorer starts with one free Repellent.',
    tuning: { supplied: true },
    ink: '#8a1e22',
    light: '#f69443',
    crest: 'M45 83Q0 73 5 43L22 57Q2 33 12 5Q19 30 30 29L29 13Q49 29 45 83Z M14 29 39 65 19 48Z',
  },
  {
    name: 'Dryad',
    rule: 'Bloom',
    text: 'The first time each pedestal is secured, everyone in the maze heals 1 HP.',
    tuning: { bloom: true },
    ink: '#087050',
    light: '#9ad77b',
    crest:
      'M45 81Q13 67 8 24Q13 45 27 56Q18 40 22 18L29 53Z M16 44Q-1 41 2 24Q18 27 16 44 M22 32Q10 18 22 5Q35 17 22 32 M26 53Q27 33 40 33Q44 49 26 53 M23 62Q5 64 2 48Q15 46 23 62',
  },
  {
    name: 'Starfall',
    rule: 'Star map',
    text: 'Reveal all pedestal locations at the start.',
    tuning: { starMap: true },
    ink: '#432776',
    light: '#c1a2fa',
    crest:
      'M50 88A43 43 0 0 1 34 5Q-2 50 50 77Z M13 8 16 19 24 23 16 26 13 36 10 26 2 23 10 19Z M30 36 33 45 41 47 33 50 30 59 27 50 19 47 27 45Z',
  },
];
const crownStart = 16;
const rewardRegion = (n) => regions[3 + n];
const pageFor = (i) => Math.floor((i - crownStart) / 4);
const pageClears = (n) => {
  const { start, stops } = rewardRegion(n);
  return record.best.slice(start, start + stops.length).filter(Boolean).length;
};
const earnedSkin = (n) =>
  Number.isInteger(n) &&
  regalia[n] &&
  (record.legacySets?.[n] || pageClears(n) === rewardRegion(n).stops.length)
    ? n
    : null;
function pageReward(i) {
  const n = pageFor(i),
    set = regalia[n];
  if (!set) return chapters[i][3];
  return pageClears(n) + '/4 · ' + set.name + ' skins + ' + set.rule;
}
function loadout(d) {
  const trial = d.chapter == null ? null : pageFor(d.chapter);
  const pick = (n) => (d.daily ? null : trial == null ? earnedSkin(n) : regalia[trial] ? trial : null);
  return {
    skins: roles.map((_, r) => pick(d.skins?.[r])),
    bullSkin: pick(d.bullSkin),
    modifier: trial == null ? pick(d.modifier) : null,
  };
}

// Preserve faces, boots, hands and signature tools. Coordinates follow the
// model atlas order on a 168-unit square, independent of board zoom.
const originalDetails = [
  'M56 39L79 36L88 48L80 70L53 60Z M26 75L48 77L55 116H26Z M0 115L60 119L78 124L95 114L106 168H0Z M82 81L98 98L106 123L85 121Z',
  'M88 25L117 19L122 50L105 67L90 58Z M66 110L78 83L86 85L77 123L68 125Z M114 76L127 74L133 108L121 109Z M57 142L86 130L115 116L133 125V168H56Z',
  'M52 0H133V58L92 61L70 51Z M69 110L79 76L88 76L86 118L73 120Z M112 79L123 76L133 108L121 111Z M63 142L86 124L98 126L106 112L128 118L132 168H63Z',
  'M0 0H140V47L59 53L0 51Z M7 84L20 65L33 73L17 116L1 115Z M70 81L85 78L94 116L75 113Z M0 115L41 120L59 125L73 115L103 133V168H0Z',
  '',
  'M55 0H120V49L96 57L78 44L55 49Z M65 95L77 70L85 75L75 111L62 111Z M105 69L118 64L135 103L119 108Z M55 126L75 120L98 124L126 116L140 168H51Z M82 91H102V107H82Z M42 76L56 61L66 66L52 84Z',
  'M70 0H133V46L96 54L76 36Z M74 47L56 52L45 90L53 119L75 117L65 83L82 63Z M116 58L127 53L139 110L120 108Z M45 127L85 133L119 127L145 121V168H45Z M0 0H65L76 37L55 49L37 93H0Z',
  'M84 20L111 14L108 45L95 49L83 39Z M61 66L77 54L80 75L69 110L52 104Z M108 39H155V82H110Z M53 112L77 116L95 115L113 109L133 168H48Z',
  'M0 0H130L112 47L90 49L66 40L19 68Z M67 66L84 62L76 109L60 109Z M109 69L121 69L131 107L111 101Z M88 85L75 111L67 159L84 166L100 153L97 111L110 158L129 168L117 129L95 86Z',
  'M0 0H125V54L115 61L85 48L0 50Z M76 86L91 71L100 77L96 120L79 116Z M116 64L151 59V108H116Z M75 140L100 134L125 123L151 168H76Z',
  'M55 0H127V43L98 56L72 42Z M66 72L85 61L91 69L84 104L95 114L75 116Z M114 73L126 61L146 109L122 109Z M73 130L93 130L125 122L148 168H66Z',
  'M70 0H141V54L117 60L83 59Z M25 0H80L99 61L88 105L42 114L33 91Z M116 64L129 51L149 112L125 116Z M63 127L115 129L130 123L141 168H61Z',
  'M86 0H134V49L97 52L89 37Z M84 67L133 51V91L96 87L82 80Z M75 153L117 146L127 168H78Z',
  'M87 25L108 12L124 22L111 42L88 39Z M119 0H168V168H120Z M43 89L66 64L72 70L51 111L20 111Z M20 168L60 111L78 117L49 168Z M96 106L113 99L140 168H101Z',
];

const costumes = new Map();
function dressed(model, skin) {
  const style = regalia[skin];
  if (!style) return imgs[model];
  const key = model + '-' + skin;
  if (!costumes.has(key)) {
    const { ink, light, crest } = style;
    const channels = ['R', 'G', 'B']
      .map((channel, k) => {
        const component = (hex) => parseInt(hex.slice(1 + 2 * k, 3 + 2 * k), 16) / 255;
        return `<feFunc${channel} type="table" tableValues="0 ${component(ink)} ${component(light)} 1"/>`;
      })
      .join('');
    const trim =
      model === 4
        ? '<use xlink:href="#wing"/><use xlink:href="#wing" transform="translate(100 0) scale(-1 1)"/>'
        : '';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 100 100" width="300" height="300">
      <defs>
        <linearGradient id="silk" x2="0" y2="1"><stop stop-color="#fff9cf"/><stop offset=".35" stop-color="${light}"/><stop offset=".8" stop-color="${ink}"/><stop offset="1" stop-color="#11122c"/></linearGradient>
        <filter id="dye" color-interpolation-filters="sRGB">
          <feColorMatrix type="saturate" values="0"/>
          <feComponentTransfer>${channels}</feComponentTransfer>
          <feComposite in2="SourceGraphic" operator="arithmetic" k2=".77" k3=".23"/>
        </filter>
        <path id="wing" fill="url(#silk)" stroke="${light}" stroke-width="1.1" stroke-linejoin="round" fill-rule="evenodd" d="${crest}"/>
        <image id="model" xlink:href="${imgs[model]}" width="100" height="100"/>
        <clipPath id="details"><path transform="scale(.595238)" d="${originalDetails[model]}"/></clipPath>
      </defs>
      ${trim}
      <use xlink:href="#model" filter="url(#dye)"/>
      ${model === 4 ? '' : '<use xlink:href="#model" clip-path="url(#details)"/>'}
      </svg>`;
    costumes.set(key, 'data:image/svg+xml;base64,' + btoa(svg));
  }
  return costumes.get(key);
}
const playArt = (role) => dressed(roleModels[role], s?.skins?.[role]);
const bullArt = () => dressed(4, s?.bullSkin);
const pawnArt = (seat) => (seat === 4 ? bullArt() : playArt(s.players[seat].role));
function wardrobe(slot = 0, preview) {
  const seats = draft.party.slice(0, draft.count);
  const bull = slot === seats.length,
    rules = slot > seats.length;
  const role = seats[slot]?.role;
  const selected = (rules ? draft.modifier : bull ? draft.bullSkin : draft.skins[role]) ?? null;
  const model = bull ? 4 : roleModels[role];
  const shown = preview ?? selected;
  const lockedPreview = shown != null && earnedSkin(shown) == null;
  const note = lockedPreview
    ? 'Clear ' + rewardRegion(shown).name + ' · ' + pageClears(shown) + '/4'
    : 'Equipped';
  sheet(
    'Skins & modifiers',
    `<div class="fittings">
  <div class="mannequins">${[...seats.map((q) => roles[q.role][0]), 'Minotaur', 'Modifier']
    .map(
      (name, j) =>
        `<button aria-label="${name}" aria-pressed="${slot === j}" onclick="wardrobe(${j})">${j > seats.length ? icon('hack', 23) + '<small>Rules</small>' : '<img alt="" src="' + (j === seats.length ? dressed(4, draft.bullSkin) : dressed(roleModels[seats[j].role], draft.skins[seats[j].role])) + '">'}</button>`,
    )
    .join('')}</div>
  <h3>${rules ? 'Game modifier' : bull ? 'Large & roaming Minotaurs' : roles[role][0]}</h3>
  ${rules ? '' : `<div class="dress-preview" style="--glint:${regalia[shown]?.light || '#efc27a'}"><img alt="" src="${dressed(model, shown)}"><div><strong>${regalia[shown]?.name || 'Original'}</strong><small>${note}</small></div></div>`}
  <div class="looks ${rules ? 'ruleset' : ''}">${[null, 0, 1, 2, 3]
    .map((n) => {
      const item = regalia[n],
        locked = item && earnedSkin(n) == null;
      return `<button style="--glint:${item?.light || '#f1cc89'}" aria-pressed="${selected === n}" ${locked && rules ? 'disabled' : ''} onclick="${locked ? 'wardrobe' : 'equip'}(${slot},${n})">
    ${rules ? icon(item ? chapterIcons[crownStart + n] : 'mark', 26) : icon(locked ? 'lock' : item ? chapterIcons[crownStart + n] : 'mark', 21)}
    <span>${rules ? item?.rule || 'No modifier' : item?.name || 'Original'}
    ${rules && item ? '<small>' + item.text + '</small>' : ''}
    ${locked && rules ? '<small>' + icon('lock', 12) + ' Clear ' + rewardRegion(n).name + '</small>' : ''}</span></button>`;
    })
    .join('')}</div>
  <button class="gold" onclick="drawSetup()">Done</button></div>`,
  );
  $('.sheet .x').onclick = drawSetup;
}
function equip(slot, n) {
  if (n != null && earnedSkin(n) == null) return;
  if (slot === draft.count + 1) draft.modifier = n;
  else if (slot === draft.count) draft.bullSkin = n;
  else draft.skins[draft.party[slot].role] = n;
  wardrobe(slot);
}
