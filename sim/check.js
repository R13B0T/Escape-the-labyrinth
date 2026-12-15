#!/usr/bin/env node
// Balance gate for CI: fails if any difficulty's average bot win rate leaves its target band.
// Seeded, so the same rules always give the same numbers.
'use strict';
const {run}=require('./run.js');
const bands={Intro:[80,97],Standard:[45,80],Expert:[28,52]};
const games=Number(process.argv[2]||400);
let failed=false;
for(const [mode,[lo,hi]] of Object.entries(bands)){
  // Use raw wins, not rounded percentages. Near either limit, extend the
  // same seeded runs on both sides of the boundary before passing or failing.
  let size=games;
  let rows=run(size,'new',1,[mode]);
  const rate=()=>100*rows.reduce((sum,row)=>sum+row.wins,0)/(size*rows.length);
  let avg=rate();
  const nearLimit=[lo,hi].some(limit=>
    Math.abs(avg-limit)<=2*Math.sqrt(limit*(100-limit)/(size*rows.length)));
  if(size<2000 && nearLimit){
    console.log(`${mode}: ${avg.toFixed(2)}% near target boundary, extending to 2000 games per party size.`);
    size=2000;
    rows=run(size,'new',1,[mode]);
    avg=rate();
  }
  const ok=avg>=lo&&avg<=hi;
  if(!ok)failed=true;
  console.log(`${ok?'PASS':'FAIL'} ${mode.padEnd(9)} ${avg.toFixed(2)}% (target ${lo}–${hi}%)  ${rows.map(r=>`${r.players}p ${(100*r.wins/size).toFixed(2)}%`).join(' · ')}`);
}
process.exit(failed?1:0);
