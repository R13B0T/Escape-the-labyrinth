// One illustrated bulletin per issue. It opens on every load until the player
// marks it read. A first visit counts as read: there is nothing new to them.
const newsKey = 'labyrinth-news-build';
const newsIssue = 'four-routes-1';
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
function storyList(stories) {
  return stories
    .map(
      ([art, title, copy]) =>
        `<div class="story"><div class="story-art">${art}</div>
      <div><strong>${title}</strong><p>${copy}</p></div></div>`,
    )
    .join('');
}

function news() {
  const stories = regalia.map(({ name, rule, text }, n) => {
    const region = rewardRegion(n);
    return [
      `<img alt="" src="${dressed([5, 4, 2, 3][n], n)}">`,
      region.name + ' · ' + roman[region.start] + '–' + roman[region.start + 3],
      `<b style="color:${regalia[n].light}">${name}</b> · ${rule}<br>${text}`,
    ];
  });
  sheet(
    'What’s new',
    `<div class="dispatch"><img alt="" src="${dressed(4, 3)}">
      <div><small class="over">Campaign · XVII – XXXII</small>
      <h3>Four new maps</h3><p>Clear Last Eclipse to begin 16 more chapters.</p></div></div>
     <p>Clear all four stops on a map to unlock its skins for explorers and Minotaurs, plus a single-game modifier. Previously earned sets stay yours.</p>
     ${storyList(stories)}
     <p class="news-tip">In <strong>New game → Skins & modifiers</strong>, tap a portrait to try a skin. Tap Rules to pick one modifier. Daily mazes stay the same for everyone.</p>
     <label class="news-read"><input type="checkbox" id="news-read"> Mark as read · stop showing this</label>
     <button class="gold" id="news-close" onclick="closeNews()">Got it</button>
     <small class="issue">Build ${buildId}</small>`,
  );
  $('.sheet').classList.add('news');
}

// The archive never reads or writes the current issue's acknowledgement.
function previousNews() {
  const img = (src) => `<img alt="" src="${src}">`;
  const stories = [
    [
      icon('fist', 30),
      'No more early ends',
      'Tap End turn with AP left and the game checks first. Keep playing is the big button, so a double tap won’t end your turn by accident.',
    ],
    [
      icon('shield', 30),
      'Name your explorers',
      'Give every character their own name in Menu → Explorers → Names. It sticks to that character in every new game, campaign chapter and Daily maze. Renaming someone on the New game screen saves it too. Leave a box empty for the default.',
    ],
    [
      img(roleArt(10)),
      'Whose token is whose',
      'Tokens on a pedestal now show their owner’s face. The Hacker is a deeper blue and the Oracle is ivory, so the two no longer look alike.',
    ],
    [
      icon('heal', 30),
      'Heal who needs it',
      'When the Medic chooses who to heal, each teammate’s hearts show under their portrait.',
    ],
    [
      icon('place', 30),
      'Clearer pedestals',
      'Pedestal shrines are smaller and their sockets sit either side, so you can see every opening on the tile.',
    ],
    [
      icon('menu', 30),
      'A new menu',
      'The menu is now a hub: resume your expedition from the top card, start a game from the big tiles, and flip settings with one tap. Every game is solo for now.',
    ],
    [
      img(roleArt(7)),
      'Earn your explorers',
      'Normal games now start with five explorers: Medic, Hacker, Adventurer, Treasure Hunter and Rogue. Clear campaign isles to unlock the other eight, ending with the Over Achiever on Last Eclipse. Daily mazes still use everyone.',
    ],
    [
      icon('turn3', 30),
      'Three ways to turn',
      'Hackers and the Rotate Tile item now offer 90°, 180° and 270° clockwise, shown as 1, 2 or 3 turns.',
    ],
    [
      img(roleArt(8)),
      'Stun the Minotaur',
      'Once per turn for 2 AP, the Minotaur Hunter’s repel always works. A repelled large Minotaur is stunned: it skips its next hunt and is harmless until then. Look for the circling stars.',
    ],
    [
      img(roleArt(11)),
      'Courier hand-offs',
      'Once per turn for 1 AP, the Courier can send or take a found item with a teammate up to 2 tiles away, even through walls. Open the Pack and tap Hand off, then tap a glowing teammate and choose the item.',
    ],
    [
      img(roleArt(2)),
      'Play the tutorial',
      'A short guided game. A coach lights up one action at a time while you move, reveal, place a token, search, use an item and hack. Find it on Home or in the menu.',
    ],
    [
      img('@item-torch.webp@'),
      'Your pack, in a ring',
      'Tap Pack and your items fan out with their count top right and cost underneath. Tap one to use it.',
    ],
    [
      icon('search', 30),
      'Every action in the ring',
      'Search, Place token, Secure together, Escape and abilities now live in the ring. Gold dots on your tile mean it has actions, cyan for the big ones.',
    ],
    [
      icon('fist', 30),
      'See banked AP',
      'Forced crossings show pips for AP banked and still owed, with lines like “Pay 1 now · 1 later”. A gold tag marks part-paid crossings.',
    ],
    [
      img('@minotaur.webp@'),
      'Up next',
      'Portraits under your name show who plays next and when the Minotaur hunts.',
    ],
    [
      img(roleArt(0)),
      'A clearer party view',
      'Tap the round counter for secured, gate and rotation tiles, and a card per explorer.',
    ],
    [
      icon('brace', 30),
      'Brace against walls',
      'Start a brace only where a wall blocks the way. Finish it from either side, even after a rotation opens the path.',
    ],
  ];
  sheet(
    'Previous news',
    `<button class="quiet" id="latest-news" onclick="news()">${icon('forward', 16)} Latest · Four new maps</button>
    <div class="dispatch"><div class="mini-ring" aria-hidden="true"><span></span>
      <i style="left:4px;top:2px">${icon('fist', 18)}</i><i class="parent" style="left:44px;top:10px">${icon('hack', 18)}</i><i style="left:58px;top:50px">${icon('brace', 18)}</i></div>
      <div><small class="over">Tile actions</small>
      <h3>Tap, then choose</h3><p>Tap a tile and its actions ring around it: move, force, brace, hack and items. Gold buttons open more choices.</p></div></div>
${storyList(stories)}
    <button class="gold" onclick="menu()">Back to menu</button>`,
  );
  $('.sheet').classList.add('news');
  $('.sheet .x').onclick = menu;
}
