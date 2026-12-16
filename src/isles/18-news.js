// One illustrated bulletin per installed build. A challenge link takes priority.
const newsKey = 'labyrinth-news-build';
function updateNews() {
  let showUpdate = false;
  try {
    const previous = localStorage.getItem(newsKey);
    // Before bulletins existed the saved run, player profile and refresh URL
    // were the only evidence of an upgrade. Don't interrupt a first visit.
    const returning =
      s ||
      localStorage.getItem(profileKey) ||
      localStorage.getItem(reminderKey) ||
      new URLSearchParams(location.search).has('refresh');
    showUpdate = previous ? previous !== buildId : !!returning;
    if (showUpdate && $('#overlay.on')) return;
    localStorage.setItem(newsKey, buildId);
  } catch {
    return;
  }
  if (showUpdate) news();
}
function news() {
  const stories = [
    [
      '@item-torch.webp@',
      'Your pack, unpacked',
      'Pack is now a bag of item slots with art, counts and cost. Tap an item to use it. Every other action lives in the ring.',
    ],
    [roleArt(5), 'Search results', 'See your find, a curse or an empty search before returning to the maze.'],
    [
      roleArt(0),
      'A clearer party view',
      'Tap the round counter for objective tiles and a card per explorer with health, tokens and location.',
    ],
  ];
  sheet(
    'What’s new',
    `
    <div class="dispatch"><div class="mini-ring" aria-hidden="true"><span></span>
      <i style="left:4px;top:2px">${icon('fist', 18)}</i><i class="parent" style="left:44px;top:10px">${icon('hack', 18)}</i><i style="left:58px;top:50px">${icon('brace', 18)}</i></div>
      <div><small class="over">Tile actions</small>
      <h3>Tap, then choose</h3><p>Tap a tile and its actions ring around it: move, force, brace, hack and items. Gold buttons open more choices.</p></div></div>
    ${stories
      .map(
        ([art, title, copy]) => `<div class="story"><div class="story-art"><img alt="" src="${art}"></div>
       <div><strong>${title}</strong><p>${copy}</p></div></div>`,
      )
      .join('')}
    <button class="gold" id="news-close" onclick="closeSheet()">Got it</button>
    <small class="issue">Build ${buildId}</small>`,
  );
  $('.sheet').classList.add('news');
}
