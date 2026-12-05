#!/usr/bin/env node
// Win rate with and without each role, plus spare rounds on wins (for star thresholds).
const {playGame,E,presets}=require('./run.js');
const games=Number(process.argv[2]||1500);
for(const mode of ['Intro','Standard','Expert']){
  E.tuning={...E.defaultTuning()};
  const res=[];
  for(const c of [2,3,4])for(let i=0;i<games;i++)res.push({...playGame(mode,c),c});
  const base=res.filter(r=>r.won).length/res.length;
  const spare={};res.filter(r=>r.won).forEach(r=>{const k=E.modes[mode].rounds-r.rounds;spare[k]=(spare[k]||0)+1;});
  console.log(`\n${mode}: overall ${(100*base).toFixed(1)}%  spare rounds on wins:`,spare);
  E.roles.forEach(([name],i)=>{
    const w=res.filter(r=>r.roles.includes(i));
    console.log(`  ${name.padEnd(16)} ${(100*w.filter(r=>r.won).length/w.length).toFixed(1)}%  (${w.length} games)`);
  });
}
