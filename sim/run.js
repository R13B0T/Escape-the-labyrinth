#!/usr/bin/env node
// Monte Carlo balance runner.
// Usage: node sim/run.js [games=2000] [preset=new|legacy] [seed=1]
'use strict';
const path=require('path');
const E=require(path.join(__dirname,'..','src','engine.js'));
const {makeBot}=require('./bot.js');

// Small seeded RNG so runs are repeatable.
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

const presets={
  new:{},
  // Approximates the original build: open maze, wandering Minotaur, no collapse or time limit, cheap rescue.
  legacy:{scaledExpert:false,extraExit:true,corridorDeck:{5:6,3:6,7:6,15:3},pedestalMask:15,rotationCount:'full',searchOncePerTile:false,rescueCost:1,rescueHp:1,
    downedHitLoses:false,hunt:false,safeStarts:false,guideRange:Infinity,collapse:false,roundLimit:false,enrage:false,trapsHidden:false}
};

function playGame(modeName,count,opts={}){
  E.headless=true;
  const roles=E.shuffle(E.roles.map((_,i)=>i)).slice(0,count);
  const party=roles.map((role,i)=>({name:`P${i+1}`,role}));
  E.start(modeName,party,false);
  const s=E.get();
  const bot=makeBot(E);
  const cap=opts.turnCap??(70*count);
  while(!s.won&&!s.lost&&s.turn<cap){
    bot.playTurn();
    E.finishCheck();
    if(s.won||s.lost)break;
    E.endTurn();
    E.finishCheck();
    if(s.won||s.lost)break;
    s.hold=false;E.beginTurn();
  }
  return {
    won:s.won,lost:s.lost?.reason?.split(/[.:]/)[0].replace(/^P\d /,'P? ')??(s.won?null:'turn cap'),
    rounds:E.round(),stars:s.stars??0,secured:E.secureCount(),openRound:s.openTurn?Math.ceil(s.openTurn/count):null,
    atGate:s.players.filter(p=>p.pos===s.gate).length,downed:s.stats.downed,hits:s.stats.hits,collapsed:s.stats.collapsed,
    lostRoles:s.lost?null:null,roles
  };
}

function summarise(results,count){
  const n=results.length,won=results.filter(r=>r.won);
  const pct=x=>(100*x/n).toFixed(0)+'%';
  const avg=(list,f)=>list.length?(list.reduce((a,r)=>a+f(r),0)/list.length).toFixed(1):'–';
  const losses=results.filter(r=>!r.won);
  const reasons={};
  for(const r of losses){const k=/fell/.test(r.lost)?'time ran out':/hit while downed|claimed/.test(r.lost)?'player lost while downed':/collapsed/.test(r.lost)?'pedestals collapsed':r.lost;reasons[k]=(reasons[k]||0)+1;}
  // A "close" loss: the gate opened, or the team was one pedestal short.
  const close=losses.filter(r=>r.openRound||r.secured>=count-1).length;
  const stars=[1,2,3].map(k=>won.filter(r=>r.stars===k).length);
  return {
    wins:won.length,win:pct(won.length),winRounds:avg(won,r=>r.rounds),allRounds:avg(results,r=>r.rounds),
    stars:stars.map(x=>pct(x)).join('/'),
    closeLoss:losses.length?(100*close/losses.length).toFixed(0)+'%':'–',
    downedPerGame:avg(results,r=>r.downed),collapsedPerGame:avg(results,r=>r.collapsed),
    reasons:Object.entries(reasons).map(([k,v])=>`${k} ${pct(v)}`).join(', ')
  };
}

function run(games,presetName,seed,modesList=['Intro','Standard','Expert'],counts=[2,3,4],overrides={}){
  const out=[];
  for(const m of modesList)for(const c of counts){
    E.rng=mulberry32(seed*1000+c*7+m.length);
    E.tuning={...E.defaultTuning(),...presets[presetName],...overrides};
    const results=Array.from({length:games},()=>playGame(m,c));
    out.push({mode:m,players:c,...summarise(results,c)});
  }
  return out;
}

if(require.main===module){
  const games=Number(process.argv[2]||1000),preset=process.argv[3]||'new',seed=Number(process.argv[4]||1);
  const rows=run(games,preset,seed);
  console.log(`preset=${preset} games=${games} per cell`);
  console.table(rows);
}
module.exports={mulberry32,run,playGame,presets,E};
