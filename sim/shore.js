const assert = require('node:assert/strict');
const E = require('../src/engine');
const party = [4, 2, 6].map((role, i) => ({ role, name: 'Explorer ' + (i + 1) }));
const s = E.start('Standard', party);
s.monsters = [];
s.tiles.forEach((t) => Object.assign(t, { kind: 'floor', mask: 15, seen: true, trap: false }));
s.players.forEach((p) => {
  p.pos = 12;
  p.started = true;
});
const action = (tile, type) => E.options(tile).find((a) => a.type === type);
action(12, 'shore').run();
action(13, 'move').run();
assert.equal(action(13, 'shore'), undefined);
assert.equal(s.engineer.tile, 12);
assert.deepEqual(s.tiles.map((t, i) => i).filter(E.shored), [6, 7, 8, 11, 12, 13, 16, 17, 18]);

// Repeat a full turn and a quarter turn on a diagonal. Both rolls must be logged.
s.column = 1;
s.tiles[6].mask = 3;
s.events.length = 0;
const rolls = [0.4, 0.25, 0.6, 0.25, 0.01];
E.rng = () => rolls.shift() ?? 0.05;
assert.ok(E.endTurn());
assert.deepEqual(
  s.events.filter((e) => e.blockedTurn).map((e) => e.blockedTurn.degrees),
  [360, 90],
);
assert.equal(
  s.events.some((e) => e.spin),
  false,
);
assert.equal(s.stats.rotation, 0);
assert.equal(s.tiles[6].mask, 3);
assert.equal(s.tiles[6].turns ?? 0, 0);

function begin(id) {
  s.events.length = 0;
  s.active = id;
  s.hold = false;
  E.beginTurn();
}
begin(1);
s.players[1].pos = 13;
s.players[1].items = ['Rotate Tile'];
for (const type of ['rotate-item', 'hack']) {
  assert.equal(action(13, type), undefined);
  assert.ok(action(14, type));
}
begin(2);
s.tiles[13].mask = 9;
action(13, 'move').run();
assert.equal(s.tiles[13].mask, 9);
assert.equal(s.pendingTurn, null);
assert.equal(s.events.at(-1).blockedTurn.tile, 13);
begin(0);
assert.ok(!E.shored(13));
begin(1);
action(13, 'hack').run();
assert.equal(s.tiles[13].mask, E.spin(9, 1));
console.log('Shore Up area, repeated rotations, Hacker, items, curse and expiry passed');
