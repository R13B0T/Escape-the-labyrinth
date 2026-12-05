#!/usr/bin/env node
// Compare rule variants on one difficulty. Usage: node sim/variants.js games mode '{"name":{...overrides}}'
const {run}=require('./run.js');
const games=Number(process.argv[2]||300),mode=process.argv[3]||'Standard';
const variants=JSON.parse(process.argv[4]||'{"base":{}}');
const modeOverrides=JSON.parse(process.argv[5]||'{}');
const {E}=require('./run.js');
Object.assign(E.modes[mode],modeOverrides);
for(const [name,o] of Object.entries(variants)){
  const rows=run(games,'new',1,[mode],[2,3,4],o);
  console.log(name.padEnd(14),rows.map(r=>`${r.players}p win ${r.win.padStart(4)} rnd ${r.winRounds} close ${r.closeLoss} [${r.reasons}]`).join(' | '));
}
