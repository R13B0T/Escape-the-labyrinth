const findArt = {
  Pick: '@item-pick.webp@',
  Torch: '@item-torch.webp@',
  Repellent: '@item-repellent.webp@',
  Medpac: '@item-medpac.webp@',
  'Rotate Tile': '@item-rotate.webp@',
  'Clinging Idol': '@item-idol.webp@',
};

// The search has already resolved. Acknowledging the result never draws or pays twice.
function showSearchResult({ kind, title }, explorer) {
  const missed = kind === 'Search result';
  const cursed = kind === 'Cursed item card';
  const label = missed ? 'Search complete' : cursed ? 'Cursed item' : 'Item found';
  const name = missed ? 'Nothing found' : title;
  const art = findArt[title];
  const image = art ? `<img src="${art}" alt="">` : icon(missed ? 'search' : 'shield', 47);
  const detail = missed
    ? s.deck.item.length
      ? ''
      : 'No items left in the maze.'
    : cursed
      ? `${esc(explorer.name)} loses 1 AP next turn, down to a minimum of 1 AP.`
      : E.items[title];
  sheet(
    `<span class="find-art" aria-hidden="true">${image}</span><span class="over">${label}</span>${esc(name)}`,
    `${detail ? '<p>' + detail + '</p>' : ''}
    ${missed || cursed ? '' : `<div class="find-pack">${icon('pack', 18)}<span>Added to ${esc(explorer.name)}’s pack</span><strong>0 AP to use</strong></div>`}
    <button id="search-continue" class="gold" onclick="closeSheet()">Continue</button>`,
  );
  const panel = $('.sheet');
  panel.classList.add('action-result', 'search-result', missed ? 'miss' : cursed ? 'cursed' : 'found');
  panel.setAttribute('aria-label', label + ' · ' + name);
  $('#search-continue').focus({ preventScroll: true });
}

function showRepelFailed() {
  sheet(
    `<span class="find-art" aria-hidden="true"><img alt="" src="${bullArt()}"></span>Repel failed`,
    '<button id="repel-continue" class="gold" onclick="closeSheet()">Continue</button>',
  );
  const panel = $('.sheet');
  panel.classList.add('action-result', 'repel-failed');
  panel.setAttribute('aria-label', 'Repel failed');
  $('#repel-continue').focus({ preventScroll: true });
}
