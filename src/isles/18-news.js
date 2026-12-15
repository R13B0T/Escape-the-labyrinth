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
      roleArt(12),
      'The Rogue joins the Isles',
      'Disarm traps in Cursed Catacombs, Briar Maze and Storm Watch.',
    ],
    [
      roleArt(0),
      'Daily teams',
      'Look for the Rogue on Wednesdays and Saturdays. Everyone plays the same maze and team.',
    ],
    [
      roleArt(9),
      'Chapter records',
      'Beat your best escape time on each island. The clock starts with your first action.',
    ],
  ];
  sheet(
    'What’s new',
    `
    <div class="dispatch"><img src="${imgs[4]}" alt=""><div><small class="over">Soundtrack update</small>
      <h3>Into the maze</h3><p>Minotaur Hunt now plays from the start of the maze until the gate opens, right through every turn.</p></div></div>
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
