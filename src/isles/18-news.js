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
      trapEmblem(),
      'Trap Disabler',
      'Find one through Search. Clear a marked trap here or next door for 0 AP.',
    ],
    [roleArt(9), 'Three Picks', 'The Mariner now starts with three Picks. Each crossing costs 1 AP.'],
    [
      roleArt(0),
      'Guide a teammate',
      'Spend your AP on their ordinary actions, including Reveal and Brace. Role abilities stay with their owner.',
    ],
    [roleArt(1), 'Matching tokens', 'Your portrait, base and pedestal tokens share your explorer’s colour.'],
  ];
  sheet(
    'What’s new',
    `
    <div class="dispatch"><img src="${roleArt(12)}" alt=""><div><small class="over">New explorer</small>
      <h3>The Rogue</h3><p>Permanently clear a marked trap here or next door for 2 AP, once per turn.</p></div></div>
    ${stories
      .map(
        (
          [art, title, copy],
          j,
        ) => `<div class="story"><div class="story-art">${j === 0 ? art : '<img alt="" src="' + art + '">'}</div>
       <div><strong>${title}</strong><p>${copy}</p></div></div>`,
      )
      .join('')}
    <button class="gold" id="news-close" onclick="closeSheet()">Got it</button>
    <small class="issue">Build ${buildId}</small>`,
  );
  $('.sheet').classList.add('news');
}
