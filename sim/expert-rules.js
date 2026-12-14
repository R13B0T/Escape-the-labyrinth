const assert=require('node:assert/strict');
const {E,mulberry32}=require('./run');
E.rng=mulberry32(98);
const party=n=>Array.from({length:n},(_,role)=>({name:'P'+role,role}));
for(const n of [2,3,4]){
  const s=E.start('Expert',party(n));
  assert.equal(new Set(s.monsters.map(m=>m.pos)).size,2);
  assert(s.monsters.every(m=>m.pos!==s.gate&&s.players.every(p=>E.dist(m.pos,p.pos)>=2)));
  assert.equal(E.mode().huntRange,n===2?2:3);
  assert.equal(E.mode().noise,n===4);
  assert.deepEqual(E.mode().pursuit,n===4?[1,2,2,3,3,3]:[1,1,2,2,3,3]);
  s.players[0].escaped=true;
  E.set(JSON.parse(JSON.stringify(s)));
  assert.equal(E.mode().huntRange,n===2?2:3);
  assert.equal(E.mode().lateCollapse,n===4);
  delete s.scaledExpert;
  s.monsters.pop();
  E.set(s);
  assert.equal(E.mode().huntRange,2);
  assert.equal(E.get().monsters.length,1);
}
for(const mode of ['Intro','Standard']){
  assert.equal(E.start(mode,party(4)).monsters.length,1);
  assert(!E.mode().noise);
}
for(const round of [4,5]){
  const s=E.start('Expert',party(4));
  s.players.forEach((p,i)=>{p.pos=21+i;});
  s.monsters=[{id:0,pos:0}];
  s.tiles.forEach(t=>{t.seen=false;t.trap=false;});
  s.active=3;s.turn=round*4;
  s.noise={pos:3,level:2};
  E.rng=()=>.4;
  assert(E.endTurn());
  assert(s.events.some(e=>e.kind==='Noise'&&e.monsterPath.tiles.join()==='1,2'));
  assert.equal(s.noise,null);
  assert.equal(s.events.filter(e=>e.kind==='Collapse').length,round===5?2:1);
}
console.log('Expert party profiles, saves, noise, pursuit and tremors passed');
