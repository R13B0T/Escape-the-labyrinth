// One illustrated bulletin per issue. It opens on every load until the player
// marks it read. A first visit counts as read: there is nothing new to them.
const newsKey = 'labyrinth-news-build';
const newsIssue = 'crown-sea-1';
function updateNews() {
  let showUpdate = false;
  try {
    const previous = localStorage.getItem(newsKey);
    const returning =
      s ||
      localStorage.getItem(profileKey) ||
      localStorage.getItem(reminderKey) ||
      new URLSearchParams(location.search).has('refresh');
    if (!previous && !returning) localStorage.setItem(newsKey, newsIssue);
    else showUpdate = previous !== newsIssue;
    if (showUpdate && $('#overlay.on')) return;
  } catch {
    return;
  }
  if (showUpdate) news();
}
function closeNews() {
  if ($('#news-read')?.checked)
    try {
      localStorage.setItem(newsKey, newsIssue);
    } catch {}
  closeSheet();
}
function news() {
  const img = (src) => `<img alt="" src="${src}">`;
  const stories = [
    [
      img(dressed(5, 0)),
      'Four new isles',
      'Sail past Last Eclipse to the Crown Sea. Each win unlocks a costume set and a rule for single games.',
    ],
    [
      img(dressed(4, 1)),
      'Dress the hunters',
      'In New game, open Skins & modifiers. Tap an explorer or the Minotaur to choose a look. The roaming hunters keep their diamond marker.',
    ],
    [
      img(dressed(2, 3)),
      'Choose a rule',
      'Try permanent crossings, free Repellent, healing pedestals or a revealed star map. Daily mazes stay the same for everyone.',
    ],
  ];
  sheet(
    'What’s new',
    `
    <div class="dispatch"><img width="82" alt="" src="${dressed(4, 3)}">
      <div><small class="over">Chapters XVII – XX</small>
      <h3>The Crown Sea</h3><p>Four isles. Four sets of skins.</p></div></div>
    ${stories
      .map(
        ([art, title, copy]) => `<div class="story"><div class="story-art">${art}</div>
       <div><strong>${title}</strong><p>${copy}</p></div></div>`,
      )
      .join('')}
    <label class="news-read"><input type="checkbox" id="news-read"> Mark as read · stop showing this</label>
    <button class="gold" id="news-close" onclick="closeNews()">Got it</button>
    <small class="issue">Build ${buildId}</small>`,
  );
  $('.sheet').classList.add('news');
}
