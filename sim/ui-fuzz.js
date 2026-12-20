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
    // Every board action now lives in the tile ring. Open a gold group first if needed.
    const ringAct = async (type, tile, text) => {
      if (tile == null) tile = await p.evaluate(() => E.actor().pos);
      await tap('#tap' + tile);
      const parent = `.ring .opt.parent[data-type="${type}"]`;
      if (await p.locator(parent).count()) await tap(parent);
      await tap(`.ring .opt[data-type="${type}"]` + (text ? `:has-text("${text}")` : ''));
    };
    await p.goto('http://127.0.0.1:' + server.address().port + '/');
    await tap('#install-tip [aria-label="Dismiss reminder"]');
    assert.equal(await p.locator('#install-tip').isVisible(), false);
    const hear = async (name) => {
      await p.waitForFunction(
        (name) => audioContext?.state === 'running' && playing?.name === name && !decoding,
        name,
      );
      assert.ok(
        await p.evaluate(
          () =>
            playing.source.loop &&
            playing.source.loopEnd < playing.source.buffer.duration &&
            playing.source.loopStart > 0,
        ),
      );
    };
    await hear('home');
    await p.evaluate(() => pauseAudio());
    await p.waitForFunction(() => audioContext.state === 'suspended');
    await p.evaluate(() => resumeAudio());
    await hear('home');
    await tap('.home .learn');
    assert.equal(await p.locator('.lesson').count(), 3);
    await tap('#guide-close');
    await tap('#campaign');
    await hear('isles');
    assert.equal(await p.locator('.pin svg').count(), 5);
    await tap('[aria-label="Next region"]');
    assert.equal(await p.locator('.pin svg').count(), 5);
    await tap('[aria-label="Next region"]');
    await tap('[data-chapter="15"]');
    assert.equal(await p.locator('#sail').count(), 0);
    await tap('.map .launch .quiet');
    await tap('#sail');
    await tap('#start-game');
    assert.match(await p.locator('.brief').innerText(), /every explorer/);
    await tap('#begin-hunt');
    assert.equal(await p.evaluate(() => s.chapter), 0);
    await hear('hunt');
    assert.equal(await p.evaluate(() => s.race.started), null);
    assert.equal(await p.locator('.race-time').textContent(), '00:00');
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
    await ringAct('search');
    await tap('#search-continue');
    const firstAction = await p.evaluate(() => s.race.started);
    assert.ok(firstAction);
    await tap('#tap11');
    // A teammate already on the pedestal adds Brace, which opens the ring.
    if (await p.locator('.ring').count()) await tap('.ring .opt:has-text("Move")');
    await ringAct('place');
    assert.deepEqual(await p.evaluate(() => [s.ap, E.secureCount(), trail]), [1, 1, [12, 11]]);
    await p.reload();
    await tap('#resume');
    assert.equal(await p.locator('.brief').isVisible(), false);
    assert.equal(await p.evaluate(() => s.race.started), firstAction);
    assert.equal(await p.locator('.thread').count(), 1);
    await tap('#pack');
    await tap('.pack-ring .opt[data-type="recall"]');
    assert.deepEqual(await p.evaluate(() => s.tiles[11].tokens), [1]);
    await hear('hunt');
    const beforeHunt = await p.evaluateHandle(() => playing.source);
    await tap('#end');
    if (await p.locator('#end-confirm').isVisible()) await tap('#end-confirm');
    assert.ok(await p.evaluate((source) => playing.source === source && !decoding, beforeHunt));
    await beforeHunt.dispose();
    assert.equal(await p.locator('.thread').count(), 0);
    // Finish each chapter from a controlled last move. Verify unlocks survive reload.
    for (let i = 0; i < 32; i++) {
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
      if (i === 0) await hear('gate');
      await ringAct('escape');
      assert.equal(await p.evaluate(() => s.won), true);
      assert.ok(await p.evaluate(() => s.personalBest && record.chapterTimes[s.chapter] === s.race.elapsed));
      if(i>=16) {
        const sets=await p.evaluate(()=>regalia.map((_,n)=>earnedSkin(n)!=null));
        assert.deepEqual(sets,[19,23,27,31].map(end=>i>=end));
        assert.equal(await p.locator('.route-prize').count(),(i+1)%4===0?1:0);
      }
      if (i === 5) {
        // Simulate a profile saved before the map expansion.
        await p.evaluate(() =>
          localStorage.setItem(profileKey, JSON.stringify({ ...record, best: record.best.slice(0, 6) })),
        );
        await p.reload();
        await tap('#campaign');
        assert.equal(await p.locator('.pin.sel').getAttribute('data-chapter'), '6');
        assert.equal(await p.evaluate(() => locked(7)), true);
        await tap('#sail');
        await tap('#start-game');
        await tap('#begin-hunt');
      } else if (i < 31) {
        await tap('.sheet button:has-text("Next chapter")');
        await tap('#start-game');
        await tap('#begin-hunt');
      }
    }
    assert.equal(await p.locator('.sheet button:has-text("Next chapter")').count(), 0);
    assert.equal(await p.evaluate(() => record.badges.includes('Beyond the Storm')), true);
    await p.reload();
    assert.deepEqual(await p.evaluate(() => [record.wins, roster().length, record.best]), [
      32,
      13,
      Array(32).fill(3),
    ]);
    assert.ok(await p.evaluate(() => Object.keys(record.chapterTimes).length === 32 && !record.times));
    // A Crown Sea victory opens independent cosmetics and a single optional rule.
    await p.evaluate(() => setup());
    await tap('#outfit');
    await tap('.looks button:has-text("Glacier")');
    await tap('.mannequins [aria-label="Minotaur"]');
    await tap('.looks button:has-text("Firebird")');
    await tap('.mannequins [aria-label="Modifier"]');
    await tap('.looks button:has-text("Bloom")');
    await tap('.fittings .gold');
    assert.deepEqual(await p.evaluate(() => {
      const kit = loadout(draft);
      const daily = loadout({...draft,daily:today()});
      return [kit.skins[1],kit.bullSkin,kit.modifier,daily.skins[1],daily.bullSkin,daily.modifier];
    }), [0,1,2,null,null,null]);
    await p.evaluate(() => closeSheet());
    // New attempts reset the clock. A loss or slower win cannot replace a clear time.
    await p.evaluate(() => {
      record.chapterTimes[31] = 60000;
      replay();
      closeSheet();
    });
    for (const [won, ms, expected] of [
      [false, 10000, 60000],
      [true, 67000, 60000],
      [true, 59000, 59000],
    ]) {
      assert.deepEqual(await p.evaluate(() => [s.race.started, s.race.target]), [null, 60000]);
      await p.evaluate(
        ([won, ms]) => {
          s.race.started = Date.now() - ms;
          s.race.elapsed = ms;
          s.won = won;
          s.stars = won ? 2 : 0;
          s.lost = won ? null : { reason: 'Time expired' };
          finishRecord();
          save();
          render();
        },
        [won, ms],
      );
      assert.equal(await p.evaluate(() => record.chapterTimes[31]), expected);
      assert.equal(await p.locator('.share-daily').count(), 0);
      assert.match(await p.locator('.sheet .target').innerText(), won ? /Clear time/ : /Time/);
      if (expected === 60000) {
        await tap('.sheet .row:has-text("Replay chapter")');
        await tap('#begin-hunt');
      }
    }
    assert.match(await p.locator('.sheet').innerText(), /Previous best/);
    await p.reload();
    assert.deepEqual(await p.evaluate(() => [record.chapterTimes[31], record.best[31]]), [59000, 3]);
    assert.deepEqual(
      await p.evaluate(() => chapterTeams.flatMap((team, i) => (team.includes(12) ? [i + 1] : []))),
      [3, 11, 13, 17],
    );
    assert.deepEqual(
      await p.evaluate(() =>
        [9, 15, 16, 17, 18, 19, 20, 21, 22].map((d) =>
          dailyTeam('2026-12-' + String(d).padStart(2, '0')).includes(12),
        ),
      ),
      [false, false, true, false, false, true, false, false, false],
    );
    console.log('Chapter timers, replay records and Rogue team rotation passed');
    await tap('.home button:has-text("Daily maze")');
    await tap('.sheet button:has-text("Start daily maze")');
    assert.match(await p.locator('.brief').innerText(), /last turn each round/);
    await tap('#begin-hunt');
    const layout = () =>
      p.evaluate(() => JSON.stringify([s.tiles, s.gate, s.players, s.monsters, s.deck, s.column]));
    const original = await layout();
    await hear('hunt');
    // Enter and leave the final explorer’s turn without restarting the loop.
    assert.ok(
      await p.evaluate(() => {
        const { source } = playing;
        const active = s.active;
        s.active = 2;
        render();
        const hunting = E.minotaurPhaseDue() && requested === 'hunt' && !decoding;
        s.active = active;
        render();
        return hunting && playing.source === source && !decoding;
      }),
    );
    await tap('.game .nav .coin');
    // The menu hub: a Resume card for the live run, play tiles, toggle tiles,
    // and no Pass & play anywhere.
    assert.equal(await p.locator('#menu-resume').isVisible(), true);
    assert.equal(await p.locator('.hub-tile').count(), 4);
    assert.equal(await p.locator('.sheet:has-text("Pass & play")').count(), 0);
    const quickBefore = await p.evaluate(() => quick);
    await tap('#menu-quick');
    assert.equal(await p.locator('#menu-quick').getAttribute('aria-checked'), String(!quickBefore));
    await tap('#menu-quick');
    await tap('#menu-music');
    assert.equal(await p.locator('#menu-music').getAttribute('aria-checked'), 'false');
    assert.equal(await p.evaluate(() => playing), null);
    await tap('.sheet .x');
    console.log('Continuous Minotaur Hunt through exploration, menu and gate music, and mute passed');
    const started = await p.evaluate(() => s.race.started);
    assert.ok(started);
    await ringAct('search');
    assert.ok(await p.locator('#overlay.on .search-result').isVisible());
    const seed = await p.evaluate(() => s.stream.value);
    const next = await p.evaluate(() => E.rng());
    await p.reload();
    await tap('#resume');
    assert.equal(await p.locator('.brief').isVisible(), false);
    assert.deepEqual(await p.evaluate(() => [s.stream.value, E.rng()]), [seed, next]);
    assert.equal(await p.evaluate(() => s.race.started), started);
    assert.equal(await p.evaluate(() => musicOn), false);
    await p.evaluate(() => {
      s.race.started -= 93000;
      s.openTurn = 1;
      s.players[0].pos = s.gate;
      s.players.slice(1).forEach((q) => (q.escaped = true));
      render();
    });
    await ringAct('escape');
    const elapsed = await p.evaluate(() => s.race.elapsed);
    assert.ok(elapsed >= 93000);
    await p.evaluate(() =>
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: async (data) => (window.challenge = data.url),
      }),
    );
    await tap('.share-daily');
    const link = await p.evaluate(() => window.challenge);
    assert.match(link, /#daily=.{10}&time=/);
    await p.goto(link);
    await p.waitForSelector('#start-daily');
    await tap('#start-daily');
    assert.equal(await p.evaluate(() => s.race.started), null);
    await tap('#begin-hunt');
    assert.equal(await layout(), original);
    assert.equal(await p.evaluate(() => s.race.target), Math.floor(elapsed / 1000) * 1000);
    console.log('Shared daily board, team, time, reload and challenge link passed');
    // Brisbane midnight is 14:00 UTC even in January, when Sydney is on AEDT.
    // Use independent browser profiles to catch any reliance on local settings.
    const dailyBoards = [];
    for (const timezoneId of ['Australia/Sydney', 'America/Los_Angeles']) {
      const page = await b.newPage({ timezoneId });
      page.on('pageerror', (e) => errors.push(e.message));
      await page.clock.install({ time: new Date('2026-01-14T13:59:00Z') });
      await page.clock.pauseAt(new Date('2026-01-14T13:59:59Z'));
      await page.goto('http://127.0.0.1:' + server.address().port + '/');
      await page.evaluate(() => dailyMenu());
      const date = page.locator('.daily-date');
      await page.clock.runFor(999);
      assert.match(await date.textContent(), /2026-01-14.*AEST/);
      await page.clock.runFor(1);
      assert.match(await date.textContent(), /2026-01-15.*AEST/);
      await page.evaluate(() => $('#start-daily').click());
      const board = () =>
        page.evaluate(() => [
          s.daily,
          s.players,
          s.tiles,
          s.gate,
          s.monsters,
          s.column,
          s.deck,
          s.stream.value,
        ]);
      const initial = await board();
      assert.equal(initial[0], '2026-01-15');
      dailyBoards.push(initial);
      await page.clock.fastForward(86400000);
      assert.deepEqual(await board(), initial);
      await page.evaluate(() => {
        history.replaceState(null, '', '#daily=2026-01-15&time=121');
        openChallenge();
        $('#start-daily').click();
        $('.sheet .row').click();
      });
      assert.deepEqual(await board(), initial);
      assert.equal(await page.evaluate(() => s.race.target), 121000);
      await page.evaluate(() => {
        dailyMenu();
        $('#start-daily').click();
        $('.sheet .row').click();
      });
      const tomorrow = await board();
      assert.equal(tomorrow[0], '2026-01-16');
      assert.notDeepEqual(tomorrow[2], initial[2]);
      await page.close();
    }
    assert.deepEqual(dailyBoards[0], dailyBoards[1]);
    console.log('AEST rollover, cross-timezone starts and dated challenges passed');
    await tap('.game .nav .coin');
    await tap('#refresh-game');
    await p.waitForURL(/refresh=/);
    await p.waitForSelector('#resume');
    assert.equal(await p.locator('#overlay.on .news').count(), 0);
    await p.evaluate(() => localStorage.setItem(newsKey, 'prior'));
    await p.reload();
    await p.waitForSelector('#news-close');
    assert.ok((await p.locator('.news img').count()) >= 3);
    // The bulletin reopens on every load until it is marked read.
    await tap('#news-close');
    await p.reload();
    await p.waitForSelector('#news-close');
    await tap('#news-read');
    await tap('#news-close');
    await p.reload();
    await p.waitForSelector('#resume');
    assert.equal(await p.locator('#overlay.on .news').count(), 0);
    // The previous issue stays available without resetting the read flag.
    await p.evaluate(() => menu());
    await tap('#menu-previous-news');
    assert.match(await p.locator('.news').innerText(), /Tap, then choose/i);
    assert.equal(await p.locator('#news-read').count(), 0);
    await tap('#latest-news');
    assert.match(await p.locator('.news').innerText(), /Star Sea/i);
    await tap('#news-close');
    assert.ok(await p.evaluate(() => localStorage.getItem(newsKey) === newsIssue));
    // The tutorial plays a guided game without touching the saved run.
    const savedRun = await p.evaluate(() => localStorage.getItem(key));
    await p.evaluate(() => tutorialStart());
    for (let n = 0; n < 40; n++) {
      await p.waitForTimeout(300);
      await p.waitForFunction(() => !busy);
      const st = await p.evaluate(
        () => tut && { sel: tut.selector, next: !!$('#coach-next'), done: !!$('#tutorial-real') },
      );
      if (st.done) break;
      if (st.next) await tap('#coach-next');
      else await p.tap(st.sel, { force: true });
    }
    assert.equal(await p.locator('#tutorial-real').isVisible(), true);
    await tap('.coach .quiet');
    await p.waitForSelector('#resume');
    assert.equal(await p.evaluate(() => localStorage.getItem(key)), savedRun);
    assert.equal(await p.evaluate(() => localStorage.getItem('labyrinth-tutorial')), 'done');
    console.log('Guided tutorial passed');
    // Five starters, campaign unlocks, and the Courier hand-off.
    const roster = await p.evaluate(() => {
      const kept = [...record.best];
      record.best.fill(0);
      const fresh = roster();
      setup();
      wardrobe(draft.count+1);
      if (document.querySelectorAll('.looks button:disabled').length !== 4) throw Error('Unreleased skins');
      if (loadout({...draft,bullSkin:0,modifier:1}).modifier != null) throw Error('Locked modifier');
      drawSetup();
      const locked = document.querySelectorAll('.seat select option[disabled]').length / draft.count;
      record.best[1] = 1;
      const afterII = roster();
      record.best.splice(0, record.best.length, ...kept);
      closeSheet(false);
      return { fresh, locked, afterII };
    });
    assert.deepEqual(roster.fresh, [1, 2, 3, 5, 12]);
    assert.equal(roster.locked, 8);
    assert.deepEqual(roster.afterII, [1, 2, 3, 5, 9, 12]);
    // Menu → Names: a character's name sticks to that character in every new game.
    const named = await p.evaluate(() => {
      namesSheet();
      const box = $('#role-name-2');
      box.value = '  Hexa ';
      box.dispatchEvent(new Event('input'));
      setup();
      const seat = draft.party.find((q) => q.role === 2).name;
      const chapter = fixedParty([2, 1]).map((q) => q.name);
      const stored = JSON.parse(localStorage.getItem(roleNameKey))[2];
      nameRole(2, '');
      closeSheet(false);
      return { seat, chapter, stored, reset: roleName(2) };
    });
    assert.deepEqual(named, { seat: 'Hexa', chapter: ['Hexa', 'Iris'], stored: 'Hexa', reset: 'Theo' });
    const courier = await p.evaluate(() => {
      s = E.start('Standard', [
        { role: 11, name: 'Orion' },
        { role: 10, name: 'Selene' },
      ]);
      Object.assign(s, { chapter: null, daily: null, solo: true, stream: configureRun(null, null) });
      Object.assign(s.players[0], { pos: 0, items: ['Torch'], starterCount: 0 });
      Object.assign(s.players[1], { pos: 2, items: ['Torch', 'Pick'], starterCount: 1 });
      s.monsters = [{ id: 0, pos: 24 }];
      s.active = 0;
      s.ap = 4;
      show('game');
      const labels = E.options(2)
        .filter((a) => a.type === 'courier')
        .map((a) => a.label);
      const far = E.options(3).some((a) => a.type === 'courier');
      ringOpen(2);
      const petals = document.querySelectorAll('.ring .opt[data-type="courier"]').length;
      ringClose();
      E.options(2)
        .find((a) => a.label === 'Take Pick from Selene')
        .run();
      return {
        labels,
        far,
        petals,
        mine: s.players[0].items,
        theirs: s.players[1].items,
        ap: s.ap,
        again: E.options(2).some((a) => a.type === 'courier'),
      };
    });
    assert.deepEqual(courier.labels, ['Send Torch to Selene', 'Take Pick from Selene']);
    assert.equal(courier.far, false);
    assert.ok(courier.petals >= 1);
    assert.deepEqual(courier.mine, ['Torch', 'Pick']);
    assert.deepEqual(courier.theirs, ['Torch']);
    assert.equal(courier.ap, 3);
    assert.equal(courier.again, false);
    // The Pack offers Hand off, which marks teammates in reach.
    await p.evaluate(() => {
      s.couriered = false;
      s.ap = 4;
      Object.assign(s.players[1], { pos: 1, items: ['Medpac'], starterCount: 0, started: true });
      render();
    });
    await tap('#pack');
    await tap('.pack-ring .opt[data-type="courier"]');
    assert.equal(await p.evaluate(() => mode), 'courier');
    await p.tap('#tap1', { force: true });
    await p.waitForSelector('.ring .opt[data-type="courier"]');
    assert.equal(await p.locator('.ring .opt[data-type="party"]').count(), 0);
    await tap('.ring .opt[data-type="courier"]:has-text("Medpac")');
    assert.deepEqual(await p.evaluate(() => s.players[0].items.includes('Medpac')), true);
    // End turn with AP left asks first; Keep playing changes nothing.
    const turnBefore = await p.evaluate(() => {
      s.events = [];
      s.ap = 2;
      render();
      return s.turn;
    });
    await p.tap('#end');
    await p.waitForSelector('#end-confirm');
    assert.match(await p.locator('.sheet').innerText(), /2 AP/);
    await p.tap('#keep-playing');
    assert.deepEqual(await p.evaluate(() => [s.turn, s.ap, $('#overlay.on') == null]), [turnBefore, 2, true]);
    await p.tap('#end');
    await tap('#end-confirm');
    assert.equal(await p.evaluate(() => s.turn), turnBefore + 1);
    // With no AP left there is nothing to lose, so End turn goes straight through.
    await p.evaluate(() => {
      s.events = [];
      s.ap = 0;
      render();
    });
    await tap('#end');
    assert.equal(await p.locator('#end-confirm').isVisible(), false);
    assert.equal(await p.evaluate(() => s.turn), turnBefore + 2);
    // A lone heal target shows their portrait and true hearts, even when unaffordable.
    const heal = await p.evaluate(() => {
      s = E.start('Standard', [
        { role: 1, name: 'Iris' },
        { role: 4, name: 'Damon' },
      ]);
      Object.assign(s, { chapter: null, daily: null, solo: true, stream: configureRun(null, null) });
      s.players.forEach((q) => Object.assign(q, { pos: 12, started: true }));
      s.players[1].hp = 2;
      s.monsters = [{ id: 0, pos: 24 }];
      s.active = 0;
      s.ap = 0;
      s.events = [];
      render();
      ringOpen(12);
      const b = document.querySelector('.ring .opt[data-type="heal"]');
      const out = {
        label: b.getAttribute('aria-label'),
        face: b.querySelector(':scope > img')?.getAttribute('src') === roleArt(4),
        full: [...b.querySelectorAll('.hearts svg')].map((h) => h.getAttribute('fill')).join(),
        filter: getComputedStyle(b).filter,
      };
      ringClose();
      return out;
    });
    assert.deepEqual(heal, { label: 'Heal Damon · 2 of 5 health · 1 AP', face: true, full: 'currentColor,currentColor,none,none,none', filter: 'none' });
    await p.evaluate(() => {
      s = null;
      restore();
      show('home');
    });
    console.log('Starter roster, campaign unlocks and Courier hand-off passed');
    // A successful Hunter's repel stuns the large Minotaur for its next hunt.
    const stun = await p.evaluate(() => {
      s = E.start('Intro', [
        { role: 8, name: 'Selene' },
        { role: 1, name: 'Iris' },
      ]);
      Object.assign(s, { chapter: null, daily: null, solo: true, stream: configureRun(null, null) });
      s.tiles.forEach((t) =>
        Object.assign(t, { seen: true, mask: 15, kind: 'floor', trap: false, collapsed: false }),
      );
      Object.assign(s.players[0], { pos: 12 });
      Object.assign(s.players[1], { pos: 0 });
      s.monsters = [{ id: 0, pos: 13 }];
      Object.assign(s, { active: 0, ap: 4, hold: false, introStep: null });
      const rng = E.rng;
      E.rng = () => 0.99;
      E.options(13)
        .find((a) => a.type === 'hunter')
        .run();
      E.rng = rng;
      const stunned = !!s.monsters[0].stunned,
        at = s.monsters[0].pos,
        spent = s.ap,
        once =
          s.repelled &&
          (s.monsters.push({ id: 1, pos: 11 }), !E.options(11).some((a) => a.type === 'hunter'));
      s.monsters.pop();
      // Walking into a stunned Minotaur does no harm.
      const hp = s.players[1].hp;
      s.players[1].pos = at;
      E.enter(1, at);
      const harmless = s.players[1].hp === hp;
      s.players[1].pos = 0;
      show('game');
      render();
      const marked = !!document.querySelector('.pawn.stunned .stun-mark');
      s.events = [];
      E.endTurn();
      const titles = s.events.map((e) => e.title);
      const result = {
        stunned,
        marked,
        stayed: s.monsters[0].pos === at,
        cleared: !s.monsters[0].stunned,
        titles,
        spent,
        once,
        harmless,
      };
      s = null;
      restore();
      show('home');
      return result;
    });
    assert.equal(stun.stunned, true);
    assert.equal(stun.marked, true);
    assert.equal(stun.stayed, true);
    assert.equal(stun.cleared, true);
    assert.ok(stun.titles.includes('Minotaur Stunned'));
    assert.equal(stun.spent, 2);
    assert.equal(stun.once, true);
    assert.equal(stun.harmless, true);
    console.log('Minotaur Hunter stun passed');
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
          $('#overlay.on .action-result .gold')?.click();
          if (s.ap < 0 || busy || s.events.length) throw Error('Turn did not settle');
        }
        return [s.mode, s.players.length, Boolean(s.won || s.lost), s.turn];
      });
      console.log(summary);
      assert.deepEqual(summary.slice(0, 3), [difficulty, 2 + i, true]);
    }
    // A missed Repel spends one AP. Success is communicated by movement alone.
    await p.evaluate(() => {
      setup();
      draft.count = 3;
      draft.difficulty = 'Standard';
      draft.party[0].role = 8;
      startRun();
      closeSheet();
      s.players.forEach((q, i) => (q.pos = 12 - i));
      s.tiles.forEach((t, i) =>
        Object.assign(t, {
          seen: true,
          collapsed: false,
          trap: false,
          kind: i === 22 ? 'gate' : 'floor',
          mask: 15,
        }),
      );
      s.gate = 22;
      s.ap = 4;
      s.monsters = [{ id: 0, pos: 13 }];
      trail = [12];
      render();
    });
    // The Hunter's repel always works, whatever the dice would say.
    for (const [roll, id] of [
      [1, 0],
      [6, 1],
    ]) {
      await p.evaluate(
        ([roll, id]) => {
          s.monsters = [{ id, pos: 13 }];
          // Once per turn: start each attempt fresh.
          Object.assign(s, { ap: 4, repelled: false });
          E.rng = () => (roll - 0.5) / 6;
          render();
        },
        [roll, id],
      );
      await ringAct('hunter', 13);
      assert.equal(await p.locator('#overlay.on').count(), 0);
      assert.ok(await p.evaluate(() => !s.monsters.some((m) => m.pos === 13)));
      assert.equal(await p.evaluate(() => s.ap), 2);
      assert.equal(await p.evaluate(() => s.monsters.some((m) => m.stunned)), id === 0);
    }
    // Boxed in, the large Minotaur cannot be driven off but is still stunned.
    await p.evaluate(() => {
      Object.assign(s, { ap: 2, repelled: false });
      s.monsters = [{ id: 0, pos: 12 }];
      for (const j of E.adjacent[12]) s.tiles[j].collapsed = true;
      render();
    });
    await ringAct('hunter', 12);
    assert.equal(await p.locator('#overlay.on .repel-failed').count(), 0);
    assert.deepEqual(await p.evaluate(() => [s.ap, s.monsters[0].pos, s.monsters[0].stunned]), [0, 12, true]);
    // The Repellent item still fails against a boxed-in Minotaur, and never stuns.
    await p.evaluate(() => {
      s.monsters = [{ id: 0, pos: 12 }];
      Object.assign(E.player(), { items: ['Repellent'], starterCount: 0 });
      render();
    });
    await ringAct('repellent', 12);
    assert.equal(await p.locator('.repel-failed h2').textContent(), 'Repel failed');
    await tap('#repel-continue');
    assert.equal(await p.evaluate(() => !!s.monsters[0].stunned), false);
    console.log('Guaranteed and boxed-in Hunter repel outcomes passed');
    // Search with the last AP, reload and use the result from Pack. Starting
    // equipment of the same kind stays in the pack and keeps its original cost.
    for (const [name, role, target] of [
      ['Torch', 10, 0],
      ['Pick', 9, 13],
      ['Trap Disabler', 1, 13],
      ['Rotate Tile', 2, 12],
      ['Repellent', 8, 12],
      ['Medpac', 1, 12],
    ]) {
      await p.evaluate(
        ([name, role]) => {
          setup();
          draft.count = 3;
          draft.difficulty = 'Standard';
          draft.party[0].role = role;
          startRun();
          closeSheet();
          s.players.forEach((q, j) => (q.pos = 12 - j));
          s.gate = 22;
          s.monsters = name === 'Repellent' ? [{ id: 1, pos: 12 }] : [];
          s.tiles.forEach((t, i) =>
            Object.assign(t, {
              kind: i === 22 ? 'gate' : 'floor',
              seen: i !== 0 && i !== 1,
              mask: 5,
              trap: false,
              searched: false,
            }),
          );
          s.players[0].hp = 3;
          s.ap = 1;
          s.deck.item = [name];
          if (name === 'Trap Disabler') Object.assign(s.tiles[13], { trap: true, trapKnown: true });
          E.rng = () => 0.6;
          trail = [12];
          render();
        },
        [name, role],
      );
      await ringAct('search');
      assert.equal(await p.evaluate(() => s.ap), 0);
      const result = p.locator('#overlay.on .search-result.found');
      assert.ok((await result.locator('h2').textContent()).includes(name));
      assert.match(await result.innerText(), /0 AP to use/);
      await tap('#search-continue');
      assert.equal(await result.isVisible(), false);
      if (name === 'Torch') {
        await p.reload();
        await tap('#resume');
      }
      await tap('#pack');
      const item = '.pack-ring .opt:has-text("' + name + '")';
      assert.match(await p.locator(item).innerText(), /0 AP/);
      await tap(item);
      if (await p.evaluate(() => Boolean(mode))) await tap('#tap' + target);
      if (name === 'Rotate Tile') {
        assert.match(await p.locator('.hunt').innerText(), /0 AP/);
        await tap('#angle1');
      }
      const initial = role === 10 ? ['Torch', 'Torch', 'Torch'] : role === 9 ? ['Pick', 'Pick', 'Pick'] : [];
      assert.deepEqual(await p.evaluate(() => [s.ap, E.player().items]), [0, initial]);
      assert.ok(
        await p.evaluate(
          (name) =>
            ({
              Torch: s.tiles[0].seen,
              Pick: E.player().pos === 13 && s.links['12-13'],
              'Trap Disabler': !s.tiles[13].trap && !s.tiles[13].trapKnown,
              'Rotate Tile': s.tiles[12].mask === 10,
              Repellent: s.monsters.length === 0,
              Medpac: E.player().hp === 5,
            })[name],
          name,
        ),
      );
      if (role === 10) {
        assert.ok(
          await p.evaluate(() => known.some((a) => a.type === 'torch' && a.cost === 1 && a.disabled)),
        );
        await p.evaluate(() => {
          s.ap = 3;
          for (const i of [1, 2, 3]) s.tiles[i].seen = false;
          render();
        });
        for (const i of [1, 2, 3]) {
          await tap('#pack');
          await tap('.pack-ring .opt:has-text("Torch")');
          if (await p.evaluate(() => Boolean(mode))) await tap('#tap' + i);
          assert.deepEqual(await p.evaluate((i) => [s.tiles[i].seen, s.ap, E.player().starterCount], i), [
            true,
            3 - i,
            3 - i,
          ]);
        }
        assert.equal(await p.evaluate(() => E.player().items.length), 0);
      }
    }
    // A miss, an empty deck and a curse must never look like usable loot.
    for (const outcome of ['miss', 'empty', 'idol']) {
      await p.evaluate((outcome) => {
        const actor = E.player();
        actor.items = [];
        actor.curseAP = 0;
        s.tiles[actor.pos].searched = false;
        s.deck.item = outcome === 'empty' ? [] : ['Clinging Idol'];
        E.rng = () => (outcome === 'miss' ? 0 : 0.6);
        s.ap = 2;
        render();
      }, outcome);
      await ringAct('search');
      const result = p.locator('#overlay.on .search-result');
      assert.match(
        await result.innerText(),
        outcome === 'idol' ? /Clinging Idol[\s\S]*1 AP next turn/i : /Nothing found/i,
      );
      if (outcome === 'empty') assert.match(await result.innerText(), /No items left/);
      assert.equal(await result.locator('.find-pack').count(), 0);
      await tap('#search-continue');
      assert.deepEqual(await p.evaluate(() => [s.ap, E.player().items, E.player().curseAP]), [
        1,
        [],
        outcome === 'idol' ? 1 : 0,
      ]);
    }
    // An older Oracle save may already have spent both starting Torches
    // before finding another, so the remaining Torch must be free.
    await p.evaluate(() => {
      const old = JSON.parse(JSON.stringify(s));
      const hero = old.players[0];
      Object.assign(hero, { role: 10, items: ['Torch'] });
      delete hero.starterCount;
      for (const turn of [1, 4])
        old.log.push({
          turn,
          message: `Torch · ${hero.name} used Torch. Reveal any hidden tile without moving.`,
        });
      s = E.set(old);
      render();
    });
    assert.ok(await p.evaluate(() => known.some((a) => a.type === 'torch' && a.cost === 0 && !a.disabled)));
    console.log('Search finds usable at 0 AP, including duplicates and saved items');
    // A guided explorer owns the action and inventory. The controller pays the AP.
    await p.evaluate(() => {
      setup();
      draft.count = 3;
      draft.difficulty = 'Standard';
      draft.party = [
        { role: 12, name: 'Myra' },
        { role: 0, name: 'Clio' },
        { role: 9, name: 'Galen' },
      ];
      startRun();
      closeSheet();
      s.players.forEach((q, j) => Object.assign(q, { pos: [12, 11, 1][j], started: true }));
      s.monsters = [];
      s.gate = 22;
      s.tiles.forEach((t, i) =>
        Object.assign(t, {
          kind: i === 22 ? 'gate' : [6, 7, 17, 21].includes(i) ? 'pedestal' : 'floor',
          seen: i !== 13,
          mask: 15,
          trap: [12, 7, 13].includes(i),
          trapKnown: i === 12 || i === 7,
          tokens: i === 6 ? [0, 1] : [],
          collapsed: false,
        }),
      );
      s.ap = 4;
      trail = [12];
      render();
    });
    assert.ok(
      await p.evaluate(() =>
        [0, 1].every((id) => {
          const token = document.querySelectorAll('.sockets .token')[id];
          return (
            token.style.getPropertyValue('--owner') === ownerColour(id) &&
            token.querySelector('img')?.getAttribute('src') === roleArt(s.players[id].role) &&
            $('#p' + id).style.getPropertyValue('--owner') === ownerColour(id)
          );
        }),
      ),
    );
    assert.ok(await p.evaluate(() => !E.options(13).some((a) => a.type === 'disarm')));
    await ringAct('disarm', 12);
    await p.reload();
    await tap('#resume');
    assert.deepEqual(
      await p.evaluate(() => [
        s.ap,
        s.tiles[12].trap,
        s.tiles[7].trap,
        s.disarmed,
        known.some((a) => a.type === 'disarm'),
      ]),
      [2, false, true, true, false],
    );
    await p.evaluate(() => {
      s.active = 1;
      s.turn = 2;
      E.beginTurn();
      trail = [11];
      render();
    });
    await ringAct('guide', 12);
    assert.deepEqual(await p.evaluate(() => [s.control, s.ap, known.some((a) => a.type === 'disarm')]), [
      0,
      4,
      false,
    ]);
    await tap('#tap13');
    assert.deepEqual(await p.evaluate(() => [s.control, s.ap, s.tiles[13].seen, s.players[0].pos]), [
      null,
      3,
      true,
      12,
    ]);
    // Braces start only against a wall: close B3's east exit toward the guided explorer.
    await p.evaluate(() => {
      s.tiles[11].mask = 13;
      render();
    });
    await ringAct('guide', 12);
    await ringAct('brace', 11);
    assert.deepEqual(await p.evaluate(() => [s.ap, s.contributions['11-12']]), [2, 0]);
    await tap('.brace-link.completing');
    await tap('.ring .opt:has-text("Brace")');
    assert.ok(await p.evaluate(() => s.links['11-12']));
    await p.evaluate(() => {
      s.deck.item = ['Trap Disabler'];
      E.rng = () => 0.6;
    });
    await ringAct('guide', 12);
    await ringAct('search');
    assert.match(await p.locator('.find-pack').innerText(), /Myra’s pack/);
    await tap('#search-continue');
    assert.deepEqual(await p.evaluate(() => [s.ap, s.players[0].items, s.players[1].items]), [
      0,
      ['Trap Disabler'],
      [],
    ]);
    console.log('Matching tokens, saved trap disarm, guided Reveal, Brace and Search passed');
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
    // Move and Brace are both offered, so the tile opens the ring.
    await tap('#tap11');
    await tap('.ring .opt:has-text("Move")');
    await ringAct('place');
    const crowd = async () => {
      await tap('#tap11');
      if (await p.locator('.ring .opt:has-text("On tile")').count())
        await tap('.ring .opt:has-text("On tile")');
      const people = [
        await p.locator('.ring .person').count(),
        await p.locator('.ring .person.current').count(),
      ];
      await tap('.ring .hub');
      if (await p.locator('.ring').count()) await tap('.ring .hub');
      assert.equal(await p.locator('.ring').count(), 0);
      return people;
    };
    assert.deepEqual(await crowd(), [4, 1]);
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
    assert.deepEqual(await crowd(), [7, 1]);
    // Exercise the A3 pile-up, every other tile and long custom names. Check
    // rendered bounds and hit testing after the game's own mobile scaling.
    await p.evaluate(async () => {
      await document.fonts.ready;
      const party = [...s.players.slice(0, 2), ...s.monsters, ...s.players.slice(2)];
      const name = s.players[0].name;
      const bounds = board.getBoundingClientRect();
      for (const count of [2, 3, 4, 5, 6, 7]) {
        s.players[0].name = count === 7 ? 'W'.repeat(18) : name;
        for (let i = 0; i < 25; i++) {
          party.forEach((q, k) => (q.pos = k < count ? i : (i + 1) % 25));
          ringOpen(i, 'party');
          const buttons = [...board.querySelectorAll('.ring .person, .ring .hub')];
          if (buttons.length !== count + 1) throw Error('Missing choices on ' + E.at(i));
          const occupied = [];
          for (const button of buttons) {
            const r = button.getBoundingClientRect();
            const target = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
            if (!button.contains(target)) throw Error('Blocked choice on ' + E.at(i));
            const parts = [button, ...button.querySelectorAll('em, b, .hearts')];
            const rects = parts.map((el) => el.getBoundingClientRect());
            for (const a of rects) {
              if (
                a.left < bounds.left ||
                a.right > bounds.right ||
                a.top < bounds.top ||
                a.bottom > bounds.bottom
              )
                throw Error('Clipped choice on ' + E.at(i));
              if (
                occupied.some(
                  (b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top,
                )
              )
                throw Error('Overlapping choices on ' + E.at(i));
            }
            occupied.push(...rects);
          }
        }
      }
      ringClose();
      party.forEach((q) => (q.pos = 11));
      s.players[0].name = name;
    });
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
    // Radial menu: one tap only for a lone Move or Reveal with Quick taps on.
    await p.evaluate(() => {
      setup();
      draft.count = 2;
      draft.party[0].role = 2;
      startRun();
      closeSheet();
      s.players.forEach((q, i) => (q.pos = i ? 0 : 12));
      s.monsters = [{ id: 0, pos: 4 }];
      s.ap = 4;
      for (const i of [11, 12, 13])
        Object.assign(s.tiles[i], {
          seen: true,
          mask: 15,
          trap: false,
          kind: 'floor',
          tokens: [],
        });
      s.tiles[13].kind = 'pedestal';
      s.tiles[13].tokens = [0];
      s.hacked = true;
      quick = true;
      trail = [12];
      render();
    });
    await tap('#tap11');
    assert.deepEqual(await p.evaluate(() => [E.player().pos, !!$('.ring')]), [11, false]);
    await p.evaluate(() => {
      E.player().pos = 12;
      quick = false;
      render();
    });
    await tap('#tap11');
    assert.equal(await p.locator('.ring .opt').count(), 1);
    await tap('.ring .opt:has-text("Move")');
    assert.equal(await p.evaluate(() => E.player().pos), 11);
    await p.evaluate(() => {
      E.player().pos = 13;
      quick = true;
      render();
    });
    await tap('#tap13');
    assert.match(await p.locator('.ring').innerText(), /recall/i);
    assert.deepEqual(await p.evaluate(() => s.tiles[13].tokens), [0]);
    await tap('.ring .hub');
    await p.evaluate(() => {
      s.hacked = false;
      render();
    });
    await tap('#tap12');
    if (await p.locator('.ring .opt.parent:has-text("Hack")').count())
      await tap('.ring .opt.parent:has-text("Hack")');
    assert.equal(await p.locator('.ring .opt:has-text("180°")').count(), 1);
    assert.equal(await p.locator('.ring .opt:has-text("270°")').count(), 1);
    assert.match(await p.locator('.ring .opt:has-text("270°")').innerText(), /3 turns/);
    await tap('.ring .opt:has-text("90°")');
    assert.deepEqual(await p.evaluate(() => [s.hacked, !!$('.ring')]), [true, false]);
    // Braces start only against a wall, but finish even after a rotation opens the edge.
    const braces = await p.evaluate(() => {
      s.ap = 4;
      s.contributions = {};
      s.links = {};
      s.players[0].pos = 12;
      s.players[1].pos = 13;
      s.tiles[12].mask = 15;
      s.tiles[13].mask = 15;
      const open = E.options(13).some((a) => a.type === 'brace');
      s.tiles[13].mask = 7;
      const wall = E.options(13).some((a) => a.type === 'brace');
      s.contributions['12-13'] = 1;
      s.tiles[13].mask = 15;
      const finish = E.options(13).some((a) => a.type === 'brace' && /Finish/.test(a.label));
      s.contributions = {};
      render();
      return [open, wall, finish];
    });
    assert.deepEqual(braces, [false, true, true]);
    console.log('Radial tile menu, Quick taps and Hack choices and brace rules passed');
    // Standard game, C3 to a hidden trap at D3. Force the draw and any rolls.
    const trigger = async (card, rolls, { capped = false, hp = 5, expectedAP = 3 } = {}) => {
      await p.evaluate(
        ({ card, rolls, capped, hp }) => {
          setup();
          draft.count = 2;
          draft.difficulty = 'Standard';
          startRun();
          closeSheet();
          fast = true;
          Object.assign(s.players[0], { pos: 12, role: 8, hp });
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
        { card, rolls, capped, hp },
      );
      assert.equal(await p.locator('.trap-mark').count(), 0);
      await tap('#tap13');
      assert.equal(await p.locator('#accept-trap').isVisible(), true);
      assert.equal(await p.locator('.trap-emblem').count(), 2);
      assert.match(await p.locator('.hunt').innerText(), /Trap at D3/);
      await p.evaluate(() => finishTurn());
      assert.deepEqual(await p.evaluate(() => [board.inert, known.length, s.turn, s.ap]), [
        true, 0, 1, expectedAP,
      ]);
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
    await trigger('spawn', [], { capped: true });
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
    assert.equal(await p.locator('.trap-mark:not(.occupied)').count(), 1);
    // A knockout burns the remaining AP immediately, even before accepting
    // the trap. Resuming the save must not grant next turn's single AP early.
    await trigger(1, [0.95], { hp: 1, expectedAP: 0 });
    assert.match(await p.locator('#trap-summary').innerText(), /Downed/i);
    await p.reload();
    await tap('#resume');
    await tap('#accept-trap');
    assert.deepEqual((await state()).slice(0, 2), [0, 0]);
    assert.equal(await p.evaluate(() => E.options(12).some((a) => !a.disabled)), false);
    await p.evaluate(() => {
      s.events = [];
      s.monsters = [];
      s.tiles[7].trap = false;
      s.solo = true;
    });
    await tap('#end');
    await p.evaluate(() => {
      s.ap = 0;
    });
    await tap('#end');
    assert.deepEqual((await state()).slice(0, 2), [0, 1]);
    await p.reload();
    await tap('#resume');
    assert.deepEqual((await state()).slice(0, 2), [0, 1]);
    console.log('Trap outcomes, downed AP, acceptance, reload and figure size checks passed');
    // Attempt to change every roster both before and after opening the chapter.
    const campaign = await p.evaluate(() => {
      const teams = new Set();
      for (const i of chapters.keys()) {
        setup(i);
        if (
          $('.sheet input,.sheet #count,.sheet .seat,.sheet #draw-remaining') ||
          document.querySelectorAll('.fixed-team img').length !== 3
        )
          throw Error('Editable team');
        const expected = chapterTeams[i].join(',');
        assign(0, 10);
        randomise();
        if (draft.party.map((q) => q.role).join(',') !== expected) throw Error('Changed team');
        draft.party[0].role = 11;
        draft.count = 4;
        startRun();
        closeSheet();
        if (s.players.map((q) => q.role).join(',') !== expected) throw Error('Wrong chapter team');
        if (!$('.effect-label')) throw Error('No effect');
        if (i === 0 && !s.tiles[s.threadTile].seen) throw Error('Missing beacon');
        if (i === 1) {
          if (document.querySelectorAll('.flood').length !== 5) throw Error('Missing flood');
          s.players[0].pos = 20;
          s.players[0].started = true;
          E.beginTurn();
          if (s.ap !== 3) throw Error('Tide AP');
        }
        if (i === 2 && document.querySelectorAll('.trap-mark').length !== 6) throw Error('Unmarked trap');
        if (i === 3) {
          s.active = 2;
          s.turn = 3;
          s.monsters = [];
          E.endTurn();
          const target = s.forecast.tile;
          s.events = [];
          s.hold = false;
          s.active = 2;
          s.turn = 6;
          E.endTurn();
          if (!s.events.some((e) => e.kind === 'Collapse' && e.focusTile === target))
            throw Error('Wrong tremor');
        }
        if (i === 4 && document.querySelectorAll('.turn-column').length !== 5) throw Error('Wrong column');
        if (i === 5) {
          s.monsters = [
            { id: 0, pos: 10 },
            { id: 1, pos: 0 },
          ];
          s.players[0].pos = 12;
          for (const i of [10, 11, 12]) Object.assign(s.tiles[i], { seen: true, mask: 15 });
          render();
          if (!$('.charge-risk')) throw Error('No charge warning');
          s.active = 2;
          s.turn = 3;
          s.openTurn = 1;
          E.endTurn();
          if (s.events.filter((e) => e.monsterPath).length !== 4) throw Error('Missing second moves');
        }
        if (i >= 6) {
          s.players.forEach((q, j) => Object.assign(q, { started: true, pos: j ? 10 + j : 12 }));
          const p = E.player();
          if (i === 6) {
            p.hp = 2;
            E.beginTurn();
            if (p.hp !== 3 || !$('.spring')) throw Error('Healing spring');
          }
          if (i === 7) {
            p.pos = 10;
            E.beginTurn();
            if (s.ap !== 5 || !$('.sun')) throw Error('Solar AP');
            s.turn = 4;
            E.beginTurn();
            if (s.ap !== 4 || !E.fieldAt(11)) throw Error('Sunbeam did not move');
          }
          if (i === 8) {
            Object.assign(s.tiles[12], {
              kind: 'floor',
              searched: false,
              seen: true,
            });
            for (const j of E.adjacent[12]) s.tiles[j].seen = false;
            E.options(12)
              .find((a) => a.type === 'search')
              .run();
            if (s.noise?.pos !== 12 || !E.adjacent[12].every((j) => s.tiles[j].seen))
              throw Error('Echo search');
          }
          if (i === 9) {
            p.pos = 20;
            s.tiles[20].mask = 1;
            const cost = () => E.options(21).find((a) => a.type === 'force').cost;
            if (cost() !== 2 || !$('.ice')) throw Error('Ice cost');
            s.turn = 4;
            if (cost() !== 3) throw Error('Ice moved');
          }
          if (i === 10) {
            E.beginTurn();
            if (s.ap !== 3 || document.querySelectorAll('.trap-mark').length !== 6)
              throw Error('Briar field');
          }
          if (i === 11) {
            Object.assign(s.tiles[12], {
              kind: 'pedestal',
              seen: true,
              tokens: [1],
            });
            s.monsters = [];
            E.options(12)
              .find((a) => a.type === 'place')
              .run();
            if (!E.adjacent[12].every((j) => s.links[E.edge(12, j)] && s.tiles[j].seen))
              throw Error('Forge passages');
          }
          if (i === 12) {
            Object.assign(s.tiles[10], { trap: true, seen: false });
            render();
            if (!$('#deco10.trap-mark')) throw Error('No storm warning');
            s.turn = 4;
            render();
            if ($('#deco10.trap-mark')) throw Error('Beacon did not move');
          }
          if (i === 13) {
            s.turn = 15;
            s.active = 2;
            s.monsters = [];
            s.forecast = { tile: 8 };
            E.endTurn();
            const quakes = s.events.filter((e) => e.kind === 'Collapse');
            if (quakes.length !== 2 || quakes[0].focusTile !== 8) throw Error('Aftershock');
          }
          if (i === 14) {
            s.players[1].pos = 12;
            E.beginTurn();
            if (s.ap !== 5 || !$('.moon')) throw Error('Moon bond');
          }
          if (i === 15) {
            s.turn = 4;
            p.pos = 0;
            E.beginTurn();
            if (s.ap !== 4) throw Error('Eclipse penalty'); // Over Achiever 5, minus 1
            p.pos = 12;
            E.beginTurn();
            render();
            if (s.ap !== 5 || document.querySelectorAll('.totality').length !== 9)
              throw Error('Eclipse shelter');
          }
        }
        if (i >= 16) {
          if (s.bullSkin !== pageFor(i) || s.skins[E.player().role] !== pageFor(i)) throw Error('Missing trial skin');
          if (i === 16) {
            s.monsters = [];
            for (const j of [12,13]) Object.assign(s.tiles[j], {mask:5,seen:true,trap:false});
            E.options(13).find(a=>a.type==='force').run();
            if (!s.links['12-13']) throw Error('Ice bridges');
          }
          if (i === 17 && !s.players.every(q=>q.items.includes('Repellent'))) throw Error('Kit');
          if (i === 18) {
            s.monsters = [];
            s.players[0].hp = 2;
            s.players[1].pos=12;
            Object.assign(s.tiles[12],{seen:true,kind:'pedestal',tokens:[]});
            E.options(12).find(a=>a.type==='secure').run();
            if (s.players[0].hp!==3) throw Error('Bloom');
            s.tiles[12].tokens=[];
            s.ap=4;
            E.options(12).find(a=>a.type==='secure').run();
            if (s.players[0].hp!==3) throw Error('Repeated Bloom');
          }
          if (i === 19 && s.tiles.some(t=>t.kind==='pedestal'&&!t.seen)) throw Error('Hidden pedestal');
        }
        teams.add(expected);
      }
      return [teams.size, new Set(roles.map((_, i) => roleArt(i))).size];
    });
    assert.deepEqual(campaign, [32, 13]);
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
        Object.assign(s.tiles[i], {
          kind: 'floor',
          mask: 5,
          seen: true,
          trap: false,
        });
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
    await tap('.ring .opt:has-text("Brace")');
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
    await tap('.ring .opt:has-text("Brace")');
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
    // The command bar must expose both ways to contribute without inspecting a tile.
    await p.evaluate(() => {
      setup();
      draft.count = 3;
      draft.difficulty = 'Standard';
      startRun();
      closeSheet();
      s.players.forEach((q, j) =>
        Object.assign(q, {
          pos: 12,
          started: true,
          role: [4, 1, 6][j],
          name: ['Nikos', 'Thalia', 'Alex'][j],
        }),
      );
      s.monsters = [];
      s.gate = 22;
      s.tiles.forEach((t, i) =>
        Object.assign(t, {
          seen: true,
          mask: i === 13 ? 5 : 7,
          kind: i === 22 ? 'gate' : [6, 12, 17, 21].includes(i) ? 'pedestal' : 'floor',
          trap: false,
          tokens: [],
          collapsed: false,
        }),
      );
      s.ap = 4;
      s.column = 3;
      trail = [12];
      render();
    });
    await tap('#tap12');
    assert.equal(await p.locator('.ring .opt[data-type="place"]').count(), 1);
    await tap('.ring .opt.parent[data-type="secure"]');
    assert.equal(await p.locator('.ring .opt[data-type="secure"]').count(), 2);
    await tap('.ring .opt[data-type="secure"]:has-text("Alex")');
    assert.deepEqual(await p.evaluate(() => [s.ap, s.tiles[12].tokens]), [2, [0, 2]]);
    assert.equal(await p.evaluate(() => known.some((a) => a.type === 'secure')), false);
    await p.evaluate(() => {
      s.tiles[12].tokens = [];
      s.players[2].pos = 7;
      s.ap = 1;
      render();
    });
    await tap('#tap12');
    assert.match(await p.locator('.ring .opt[data-type="secure"]').innerText(), /Bank 1/);
    await tap('.ring .opt[data-type="secure"]');
    assert.deepEqual(await p.evaluate(() => [s.ap, s.tiles[12].tokens]), [0, []]);
    await p.evaluate(() => {
      s.ap = 4;
      render();
    });
    await ringAct('secure');
    assert.deepEqual(await p.evaluate(() => [s.ap, s.tiles[12].tokens]), [3, [0, 1]]);
    await ringAct('shore');
    // D3 would spin 180 degrees without changing its exits. D1 is outside the braces.
    await p.evaluate(() => {
      const rolls = [0.39, 0.4, 0.26, 0.025, 0.08];
      E.rng = () => rolls.shift() ?? 0.12;
    });
    await tap('#end');
    if (await p.locator('#end-confirm').isVisible()) await tap('#end-confirm');
    assert.deepEqual(
      await p.evaluate(() => [s.tiles[13].mask, s.tiles[13].turns ?? 0, s.tiles[3].turns, s.stats.rotation]),
      [5, 0, 1, 1],
    );
    assert.match(await p.locator('.hunt').innerText(), /Shore Up stopped 1 rotation/);
    assert.equal(await p.locator('.guarded').count(), 9);
    await p.setViewportSize({ width: 844, height: 390 });
    await p.waitForFunction(() => $('main').style.transform.includes('rotate(-90deg)'));
    await p.evaluate(() => menu());
    await tap('#menu-portrait');
    assert.equal(await p.evaluate(() => localStorage.getItem(portraitKey)), 'off');
    assert.ok(await p.evaluate(() => $('main').style.transform.includes('rotate(0deg)')));
    await tap('#menu-portrait');
    assert.equal(await p.evaluate(() => localStorage.getItem(portraitKey)), 'on');
    console.log('Joint securing, AP banking, Shore Up and phone orientation checks passed');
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
