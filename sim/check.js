#!/usr/bin/env node
// Balance gate for CI: fails if any difficulty's average bot win rate leaves its target band.
// Seeded, so the same rules always give the same numbers.
'use strict';
const {run}=require('./run.js');
// The once-per-round pursuit playtest puts Standard near a 50% escape rate.
const bands={Intro:[80,97],Standard:[45,80],Expert:[28,52]};
const games=Number(process.argv[2]||400);
let failed=false;
for(const [mode,[lo,hi]] of Object.entries(bands)){
  const rows=run(games,'new',1,[mode]);
  const avg=rows.reduce((a,r)=>a+parseFloat(r.win),0)/rows.length;
  const ok=avg>=lo&&avg<=hi;
  if(!ok)failed=true;
  console.log(`${ok?'PASS':'FAIL'} ${mode.padEnd(9)} ${avg.toFixed(1)}% (target ${lo}–${hi}%)  ${rows.map(r=>`${r.players}p ${r.win}`).join(' · ')}`);
}
process.exit(failed?1:0);
