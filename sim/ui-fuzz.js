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
    await tap('#campaign');
    assert.equal(await p.locator('.pin svg').count(), 5);
    await tap('#sail');
    await tap('#start-game');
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
    await tap('#search');
    const seed = await p.evaluate(() => s.stream.value);
    const next = await p.evaluate(() => E.rng());
    await p.reload();
    await tap('#resume');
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
      const summary = await p.evaluate(async () => {
        for (let step = 0; step < 400 && !s.lost && !s.won; step++) {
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
