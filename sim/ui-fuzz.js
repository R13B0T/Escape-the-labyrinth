#!/usr/bin/env node
// Run against the built offline document, never against a user's profile.
const { chromium } = require('playwright');
const path = require('node:path'),
  assert = require('node:assert/strict');
const { createServer } = require('node:http');
const game = require('node:fs').readFileSync(path.join(__dirname, '..', 'Escape-the-Labyrinth.html'));
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const server = createServer((req, res) => {
    if (req.url === '/manifest.webmanifest') {
      res.setHeader('Content-Type', 'application/manifest+json');
      return res.end(require('node:fs').readFileSync(path.join(__dirname, '..', 'manifest.webmanifest')));
    }
    res.setHeader('Content-Type', 'text/html');
    res.end(game);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.setDefaultTimeout(8000);
    const tap = async (sel) => {
      await p.tap(sel);
      await p.waitForFunction(() => !busy);
    };
    await p.goto('http://127.0.0.1:' + server.address().port + '/');
    await tap('#install-tip [aria-label="Dismiss reminder"]');
    assert.equal(await p.locator('#install-tip').isVisible(), false);
    await tap('.home .learn');
    assert.equal(await p.locator('.lesson').count(), 3);
    await tap('#guide-close');
    await tap('#campaign');
    assert.equal(await p.locator('.pin svg').count(), 5);
    await tap('#sail');
    await tap('#start-game');
    assert.match(await p.locator('.brief').innerText(), /every explorer/);
    await tap('#begin-hunt');
    assert.equal(await p.evaluate(() => s.chapter), 0);
    // Known connected corridor and pedestal. Exercise real board controls and reload.
    await p.evaluate(() => {
      s.players[0].pos = 12;
      for (const i of [11, 12])
        Object.assign(s.tiles[i], {
          seen: true,
          mask: 15,
          trap: false,
          kind: i === 11 ? 'pedestal' : 'floor',
          tokens: i === 11 ? [1] : [],
        });
      s.monsters[0].pos = 0;
      trail = [12];
      render();
    });
    await tap('#search');
    await tap('#tap11');
    await tap('#place');
    assert.deepEqual(await p.evaluate(() => [s.ap, E.secureCount(), trail]), [1, 1, [12, 11]]);
    await p.reload();
    await tap('#resume');
    assert.equal(await p.locator('.brief').isVisible(), false);
    assert.equal(await p.locator('.thread').count(), 1);
    await tap('#pack');
    await tap('.sheet button:has-text("Recall from")');
    assert.deepEqual(await p.evaluate(() => s.tiles[11].tokens), [1]);
    await tap('#end');
    assert.equal(await p.locator('.thread').count(), 0);
    // Finish each chapter from a controlled last move. Verify unlocks survive reload.
    for (let i = 0; i < 6; i++) {
      assert.equal(await p.evaluate(() => s.chapter), i);
      await p.evaluate(() => {
        s.openTurn = s.turn;
        s.players.forEach((q, j) => {
          q.escaped = j !== s.active;
          q.pos = s.gate;
        });
        s.pendingTurn = null;
        s.ap = 1;
        render();
      });
      await tap('#escape');
      assert.equal(await p.evaluate(() => s.won), true);
      if (i < 5) {
        await tap('.sheet button:has-text("Next chapter")');
        await tap('#start-game');
        await tap('#begin-hunt');
      }
    }
    await p.reload();
    assert.deepEqual(await p.evaluate(() => [record.wins, roster().length, record.best]), [
      6,
      12,
      [3, 3, 3, 3, 3, 3],
    ]);
    await tap('.home button:has-text("Daily maze")');
    await tap('.sheet button:has-text("Start daily maze")');
    assert.match(await p.locator('.brief').innerText(), /last turn each round/);
    await tap('#begin-hunt');
    await tap('#search');
    const seed = await p.evaluate(() => s.stream.value);
    const next = await p.evaluate(() => E.rng());
    await p.reload();
    await tap('#resume');
    assert.equal(await p.locator('.brief').isVisible(), false);
    assert.deepEqual(await p.evaluate(() => [s.stream.value, E.rng()]), [seed, next]);
    await tap('.game .nav .coin');
    await tap('#refresh-game');
    await p.waitForURL(/refresh=/);
    await p.waitForSelector('#resume');
    // Randomised actions through UI handlers, including role, item and forced actions.
    for (const [i, difficulty] of ['Intro', 'Standard', 'Expert'].entries()) {
      await p.evaluate(() => show('home'));
      await tap('#new');
      await p.selectOption('#difficulty', difficulty);
      await p.selectOption('#count', String(2 + i));
      await tap('#draw-remaining');
      await tap('#start-game');
      if (await p.locator('.sheet button:visible:has-text("Replace and start")').count())
        await tap('.sheet button:has-text("Replace and start")');
      assert.equal(await p.locator('#begin-hunt').isVisible(), true);
      if (difficulty === 'Expert') assert.match(await p.locator('.brief').innerText(), /loudest noise/);
      await tap('#begin-hunt');
      const summary = await p.evaluate(async () => {
        for (let step = 0; step < 400 && !s.lost && !s.won; step++) {
          if (s.trapResult) {
            await acceptTrap();
            continue;
          }
          if (s.hold) {
            ready();
            continue;
          }
          const legal = known.filter((a) => !a.disabled);
          const pick = legal[Math.floor(Math.random() * legal.length)];
          if (pick && (s.pendingTurn || s.control != null || Math.random() < 0.84)) await act(pick);
          else await finishTurn();
          if (s.ap < 0 || busy || s.events.length) throw Error('Turn did not settle');
        }
        return [s.mode, s.players.length, Boolean(s.won || s.lost), s.turn];
      });
      console.log(summary);
      assert.deepEqual(summary.slice(0, 3), [difficulty, 2 + i, true]);
    }
    // Make one full party share a pedestal, then fill the same tile with all
    // three monsters. A downed explorer must still be on the correct square.
    await p.evaluate(() => {
      setup();
      draft.count = 4;
      draft.difficulty = 'Expert';
      startRun();
      closeSheet();
      s.players.forEach((q, i) => (q.pos = i ? 11 : 12));
      s.players[1].hp = 0;
      s.monsters = [{ id: 0, pos: 8 }];
      s.gate = 2;
      for (const i of [11, 12])
        Object.assign(s.tiles[i], {
          seen: true,
          mask: 15,
          trap: false,
          kind: i === 11 ? 'pedestal' : 'floor',
          tokens: i === 11 ? [1] : [],
        });
      trail = [12];
      render();
    });
    await tap('#tap11');
    await tap('#place');
    await tap('#tap11');
    assert.equal(await p.locator('.lineup .member').count(), 4);
    assert.equal(await p.locator('.lineup .current').count(), 1);
    await tap('.sheet .x');
    await p.evaluate(() => {
      s.monsters = [0, 1, 2].map((id) => ({ id, pos: 11 }));
      render();
    });
    const cluster = await p.evaluate(() => {
      const tile = $('#tap11').getBoundingClientRect();
      const centres = Array.from(document.querySelectorAll('.pawn'), (e) => {
        const r = e.getBoundingClientRect();
        return [r.x + r.width / 2, r.y + r.height / 2];
      });
      return [
        new Set(centres.map((pair) => pair.join(','))).size,
        centres.every(([x, y]) => x > tile.left && x < tile.right && y > tile.top && y < tile.bottom),
        s.tiles[11].tokens.length,
        document.querySelectorAll('.sockets .token').length,
      ];
    });
    assert.deepEqual(cluster, [7, true, 2, 2]);
    await tap('#tap11');
    assert.equal(await p.locator('.lineup .member').count(), 7);
    await tap('.sheet .x');
    // Check the animated path and orientation for a negative quarter turn.
    await p.evaluate(async () => {
      s.monsters = [{ id: 0, pos: 8 }];
      s.players[0].role = 6;
      s.tiles[12].mask = 9;
      fast = false;
      render();
    });
    await tap('#tap12');
    await tap('.commands button:first-child');
    assert.deepEqual(
      await p.evaluate(() => [
        s.players[0].pos,
        s.tiles[12].mask,
        document.querySelectorAll('.moving,.turning,.gait').length,
      ]),
      [12, 12, 0],
    );
    console.log('Shared pedestal, crowded tile and movement checks passed');
    // Standard game, C3 to a hidden trap at D3. Force the draw and any rolls.
    const trigger = async (card, rolls, capped = false) => {
      await p.evaluate(
        ({ card, rolls, capped }) => {
          setup();
          draft.count = 2;
          draft.difficulty = 'Standard';
          startRun();
          closeSheet();
          fast = true;
          Object.assign(s.players[0], { pos: 12, role: 8, hp: 5 });
          s.players[1].pos = 7;
          s.gate = 22;
          s.monsters = [{ id: 0, pos: 14 }];
          if (capped) s.monsters.push({ id: 1, pos: 19 });
          for (const i of [12, 13])
            Object.assign(s.tiles[i], {
              seen: true,
              mask: 15,
              kind: 'floor',
              trap: i === 13,
              trapKnown: false,
            });
          trail = [12];
          s.ap = 4;
          s.deck.trap.push(card);
          E.rng = () => rolls.shift() ?? 0.12;
          render();
        },
        { card, rolls, capped },
      );
      assert.equal(await p.locator('.trap-mark').count(), 0);
      await tap('#tap13');
      assert.equal(await p.locator('#accept-trap').isVisible(), true);
      assert.equal(await p.locator('.trap-emblem').count(), 2);
      assert.match(await p.locator('.hunt').innerText(), /Trap at D3/);
      await p.evaluate(() => finishTurn());
      assert.deepEqual(await p.evaluate(() => [board.inert, known.length, s.turn, s.ap]), [true, 0, 1, 3]);
    };
    await trigger('spawn', [0.68, 0.52]);
    assert.match(await p.locator('#trap-summary').innerText(), /New Minotaur at E4/i);
    assert.equal(await p.locator('#tile19.arrival').count(), 1);
    await tap('#accept-trap');
    assert.equal(await p.locator('#m1.roamer .roamer-mark').count(), 1);
    assert.equal(
      await p.evaluate(() => {
        const width = $('#tap13').getBoundingClientRect().width;
        return [...board.querySelectorAll('.pawn img')].every(
          (img) => img.getBoundingClientRect().width < width * 0.76,
        );
      }),
      true,
    );
    await tap('.hunt');
    assert.match(await p.locator('.hunt-locations').innerText(), /Roamer · E4/);
    await tap('#begin-hunt');
    await trigger('spawn', [], true);
    assert.match(await p.locator('#trap-summary').innerText(), /No new Minotaur/i);
    assert.equal(await p.evaluate(() => s.monsters.length), 2);
    await tap('#accept-trap');
    await trigger(1, [0.1]);
    assert.match(await p.locator('#trap-summary').innerText(), /Dodged/i);
    assert.equal(await p.evaluate(() => E.player().hp), 5);
    await tap('#accept-trap');
    await trigger(2, [0.95]);
    assert.match(await p.locator('#trap-summary').innerText(), /Lost 2 HP/i);
    const state = () => p.evaluate(() => [E.player().hp, s.ap, s.stats.trapsSprung, s.rollHistory.length]);
    const saved = await state();
    assert.deepEqual(saved.slice(0, 3), [3, 3, 1]);
    await p.reload();
    await tap('#resume');
    assert.match(await p.locator('#trap-summary').innerText(), /Lost 2 HP/i);
    await tap('#accept-trap');
    assert.deepEqual(await state(), saved);
    assert.equal(await p.evaluate(() => board.inert), false);
    await tap('#tap12');
    assert.equal(await p.evaluate(() => E.player().pos), 12);
    console.log('Trap outcomes, acceptance, reload and figure size checks passed');
    // A chapter must never draft from another chapter's pool, even after shuffling.
    const campaign = await p.evaluate(() => {
      const pools = [];
      for (const i of chapters.keys()) {
        setup(i);
        const choices = Array.from($('.seat select').options, (o) => +o.value);
        randomise();
        if (
          new Set(draft.party.map((q) => q.role)).size !== 4 ||
          draft.party.some((q) => !choices.includes(q.role))
        )
          throw Error('Bad chapter party');
        pools.push(choices.join(','));
      }
      closeSheet();
      return [new Set(pools).size, new Set(roles.map((_, i) => roleArt(i))).size];
    });
    assert.deepEqual(campaign, [6, 12]);
    await p.setViewportSize({ width: 1024, height: 768 });
    await p.waitForSelector('main.wide');
    await p.evaluate(() => {
      setup();
      draft.count = 2;
      draft.difficulty = 'Standard';
      assign(0, 4);
      assign(1, 1);
      startRun();
      closeSheet();
      s.players.forEach((q, i) => (q.pos = 11 + i));
      for (const i of [11, 12])
        Object.assign(s.tiles[i], { kind: 'floor', mask: 5, seen: true, trap: false });
      s.gate = 14;
      Object.assign(s.tiles[14], { kind: 'gate', seen: true });
      s.ap = 4;
      render();
    });
    assert.equal(await p.locator('.party-panel .crew-row').count(), 2);
    assert.ok(await p.evaluate(() => $('#p0 img').src === roleArt(4) && $('#p1 img').src === roleArt(1)));
    const overlap = await p.evaluate(
      () => board.getBoundingClientRect().right > $('.party-panel').getBoundingClientRect().left,
    );
    assert.equal(overlap, false);
    await tap('.brace-link');
    await tap('.sheet .row');
    assert.deepEqual(await p.evaluate(() => [s.ap, s.contributions['11-12'], E.blocked(11, 12)]), [
      3,
      0,
      true,
    ]);
    await p.evaluate(() => {
      s.active = 1;
      s.ap = 4;
      render();
    });
    await tap('.brace-link.completing');
    await tap('.sheet .row');
    assert.deepEqual(await p.evaluate(() => [s.ap, s.links['11-12'], E.blocked(11, 12), s.stats.braced]), [
      3,
      true,
      false,
      1,
    ]);
    await p.evaluate(() => {
      s.openTurn = s.turn;
      render();
    });
    assert.equal(await p.locator('#deco14 .gateway.open').isVisible(), true);
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForSelector('main:not(.wide)');
    assert.equal(await p.locator('.party-panel').isVisible(), false);
    assert.deepEqual(await p.evaluate(() => [s.ap, s.active, s.links['11-12']]), [3, 1, true]);
    console.log('Chapter parties, role models, landscape rotation, gate and bracing checks passed');
    assert.deepEqual(errors, []);
    console.log('Isles, daily, save, update, turn and party checks passed');
  } finally {
    await b.close();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
