#!/usr/bin/env node
// Plays random games through the real built page and reports any page errors.
// Usage: node sim/ui-fuzz.js   (needs Playwright with Chromium)
const {chromium}=require('playwright');
const path=require('path');
(async()=>{
  const b=await chromium.launch();
  const p=await b.newPage({viewport:{width:1180,height:820},reducedMotion:'reduce'});
  const errs=[];
  p.on('pageerror',e=>errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
  await p.goto('file://'+path.join(__dirname,'..','Escape-the-Labyrinth.html'));
  if(await p.$('#venture'))await p.click('#venture');
  const results=[];
  for(const mode of ['Expert','Intro','Standard']){
    await p.click('#new');
    await p.selectOption('#difficulty',mode);
    await p.selectOption('#count',String(2+results.length));
    await p.click('#draw-remaining');
    await p.click('#start-game');
    if(await p.$('#exit-opening:visible'))await p.click('#exit-opening');
    for(let step=0;step<1500;step++){
      if(await p.$('body.rotating')){await p.waitForTimeout(100);continue;}
      const over=await p.evaluate(()=>{const s=globalThis.LabyrinthEngine.get();return s.won||Boolean(s.lost);});
      if(over&&await p.$('#review-board:visible')){await p.click('#review-board');break;}
      if(await p.$('dialog[open], .trap-reel, body.rotating')){
        for(const id of ['#reveal-card','#event-next','#ready']){
          const el=await p.$(id+':not([disabled])');
          if(el){await el.click();break;}
        }
        continue;
      }
      if(over)break;
      const pending=await p.evaluate(()=>Boolean(globalThis.LabyrinthEngine.get().pendingTurn));
      if(!pending)await p.click(`[data-tile="${Math.floor(Math.random()*25)}"]`,{force:true});
      if(await p.$("dialog[open], .trap-reel, body.rotating"))continue;
      const acts=await p.$$('#actions .action:not([disabled]), #search-here.available');
      if(acts.length&&Math.random()<0.8)await acts[Math.floor(Math.random()*acts.length)].click();
      else if(Math.random()<0.25&&!(await p.$('#end[disabled]')))await p.click('#end');
    }
    results.push({mode,...await p.evaluate(()=>{const s=globalThis.LabyrinthEngine.get();return {won:s.won,lost:s.lost?.reason,turn:s.turn,stats:s.stats};})});
  }
  console.log(JSON.stringify(results,null,1));
  console.log('errors',errs);
  await b.close();
  process.exit(errs.length?1:0);
})();
