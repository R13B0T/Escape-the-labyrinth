// Heuristic bot players for balance testing. They play through the same engine as the iPad build.
// They aim to play like a sensible, co-operative table: explore, pair tokens, rescue, then run for the gate.
'use strict';

function makeBot(E){
  const S=()=>E.get();
  const {adjacent,dist}=E;

  // Path costs over the board. Hidden tiles are guessed, collapsed tiles are walls.
  function costs(from,p){
    const s=S(),hasPick=p.items.includes('Pick');
    const best=Array(25).fill(Infinity),prev=Array(25).fill(-1);
    best[from]=0;
    const queue=[from];
    while(queue.length){
      queue.sort((x,y)=>best[x]-best[y]);
      const u=queue.shift();
      for(const v of adjacent[u]){
        if(v<0||s.tiles[v].collapsed)continue;
        let c;
        const tu=s.tiles[u],tv=s.tiles[v];
        if(!tu.seen)c=2.5;
        else if(!tv.seen)c=E.floorOpening(u,v)?2:3;
        else if(!E.blocked(u,v))c=1;
        else c=hasPick?1.5:p.role===2?2:3;
        if(E.monstersAt(v).length)c+=p.hp<=1?40:p.hp<=2?6:2;
        if(tv.trapKnown||(!E.trapsHidden()&&tv.trap&&tv.seen))c+=p.hp<=2?8:1.5;
        if(s.monsters.some(m=>dist(m.pos,v)===1))c+=p.hp<=1?3:0.4;
        if(best[u]+c<best[v]){best[v]=best[u]+c;prev[v]=u;queue.push(v);}
      }
    }
    return {best,prev};
  }
  function firstStep(prev,from,to){
    let v=to;
    if(prev[v]<0)return -1;
    while(prev[v]!==from){v=prev[v];if(v<0)return -1;}
    return v;
  }

  // Decide where this player should be heading.
  function goal(id){
    const s=S(),p=s.players[id],n=s.players.length;
    const mine=costs(p.pos,p);
    // 1. Rescue: the nearest standing player goes to a downed teammate.
    if(p.hp>0){
      for(const [j,q] of s.players.entries()){
        if(j===id||q.hp>0)continue;
        const helpers=s.players.map((r,k)=>({k,c:r.hp>0&&k!==j?costs(r.pos,r).best[q.pos]:Infinity})).sort((x,y)=>x.c-y.c);
        if(helpers[0].k===id&&helpers[0].c<9)return {tile:q.pos,why:'rescue',target:j};
      }
    }
    // 2. Gate open: everyone runs.
    if(s.openTurn)return {tile:s.gate,why:'gate'};
    // Downed players drift toward the nearest standing teammate so they can be rescued.
    if(!p.hp){
      const helper=s.players.map((r,k)=>({k,r})).filter(x=>x.k!==id&&x.r.hp>0).sort((x,y)=>mine.best[x.r.pos]-mine.best[y.r.pos])[0];
      if(helper)return {tile:helper.r.pos,why:'regroup'};
    }
    // 3. Pedestal work.
    const pedestals=s.tiles.map((t,i)=>({t,i})).filter(({t})=>t.kind==='pedestal'&&t.seen&&!t.collapsed&&t.tokens.length<2);
    const tasks=[];
    if(E.available(id)>0){
      for(const {t,i} of pedestals){
        if(t.tokens.includes(id))continue;
        if(!E.feasible(i,[id]))continue;
        // Prefer finishing a half-done pedestal; avoid one another player is closer to for a fresh start.
        let c=mine.best[i]+(t.tokens.length?0:3);
        if(!t.tokens.length){
          const closer=s.players.some((q,k)=>k!==id&&E.available(k)>0&&costs(q.pos,q).best[i]<mine.best[i]-1&&!s.tiles.some(u=>u.tokens.length===1&&u.tokens[0]===k));
          if(closer)c+=4;
        }
        if(E.monstersAt(i).length)c+=3;
        tasks.push({tile:i,why:'pedestal',c});
      }
    }
    tasks.sort((x,y)=>x.c-y.c);
    const needed=n-E.secureCount();
    const knownSlots=pedestals.length;
    if(tasks.length&&(tasks[0].c<12||knownSlots>=needed))return tasks[0];
    // 4. Explore for more pedestals.
    if(knownSlots<needed||!tasks.length&&E.available(id)>0){
      const hidden=s.tiles.map((t,i)=>({t,i})).filter(({t})=>!t.seen&&!t.collapsed);
      if(hidden.length){
        // Spread out: discount tiles far from teammates.
        const pick=hidden.map(({i})=>({i,c:mine.best[i]-0.3*Math.min(...s.players.filter((_,k)=>k!==id).map(q=>dist(q.pos,i)),4)})).sort((x,y)=>x.c-y.c)[0];
        return {tile:pick.i,why:'explore'};
      }
    }
    if(tasks.length)return tasks[0];
    // 5. Nothing to do: wait near the gate, helping where possible.
    return {tile:s.gate,why:'stage'};
  }

  function find(tile,type,extra=()=>true){
    return E.options(tile).find(a=>a.type===type&&!a.disabled&&extra(a));
  }

  // Pick one action for the active player, or null to end the turn.
  function choose(){
    const s=S(),id=s.active,p=s.players[id];
    if(!E.inMaze(p))return null;
    if(s.pendingTurn){
      const t=s.pendingTurn.tile,g=goal(id);
      const score=dir=>{const keep=s.tiles[t].mask;s.tiles[t].mask=E.spin(keep,dir>0?1:3);const c=costs(p.pos,p).best[g.tile];s.tiles[t].mask=keep;return c;};
      return find(t,'curse',a=>a.dir===(score(1)<=score(-1)?1:-1));
    }
    if(s.openTurn&&p.pos===s.gate)return find(p.pos,'escape');
    // Engineer: spend the last AP shoring up the area they stand in.
    const g=goal(id);
    const here=p.pos;
    // Emergency care.
    if(p.hp&&p.hp<=2&&p.items.includes('Medpac'))return find(here,'medpac');
    if(p.role===1&&p.hp){
      for(const [j,q] of s.players.entries()){
        if(q.hp>2)continue;
        const a=find(q.pos,'heal',x=>x.target===j);
        if(a)return a;
      }
    }
    // Drive off a Minotaur that is on us, next to us while we are weak, or squatting on our pedestal.
    const threats=s.monsters.filter(m=>m.pos===here||(dist(m.pos,here)===1&&(p.hp<=2||m.pos===g.tile)));
    for(const m of threats){
      const a=find(m.pos,'hunter',x=>x.monster===m.id)||find(m.pos,'repellent',x=>x.monster===m.id);
      if(a)return a;
    }
    // At the goal.
    if(here===g.tile){
      if(g.why==='rescue'){const a=find(here,'rescue',x=>x.target===g.target);if(a)return a;}
      if(g.why==='pedestal'){
        const partner=find(here,'secure');
        if(partner)return partner;
        const a=find(here,'place');if(a)return a;
      }
      if(g.why==='gate'||g.why==='stage'){
        const a=p.hp&&s.ap>=1&&find(here,'search');
        if(a&&g.why==='stage')return a;
        return null;
      }
      if(g.why==='regroup')return null;
    }
    // Torch a far-away hidden tile when we are hunting for pedestals.
    if(g.why==='explore'&&p.items.includes('Torch')){
      const far=s.tiles.map((t,i)=>({t,i})).filter(({t})=>!t.seen&&!t.collapsed).sort((x,y)=>Math.min(...s.players.map(q=>dist(q.pos,y.i)))-Math.min(...s.players.map(q=>dist(q.pos,x.i))))[0];
      if(far){const a=find(far.i,'torch');if(a)return a;}
    }
    const {prev}=costs(here,p);
    const v=firstStep(prev,here,g.tile);
    if(v<0)return null;
    const tv=s.tiles[v];
    // Use leftover AP on a search rather than banking a single point.
    const searchable=p.hp&&find(here,'search');
    if(searchable&&s.ap===1&&!(tv.seen&&!E.blocked(here,v))&&!(!tv.seen&&E.floorOpening(here,v)))return searchable;
    if(searchable&&s.ap>=4&&g.why!=='gate'&&g.why!=='rescue'&&E.random?.()<0.35)return searchable;
    if(tv.seen&&!E.blocked(here,v)){
      if(p.hp<=1&&E.monstersAt(v).length)return searchable||null;
      return find(v,'move');
    }
    if(!tv.seen){
      return find(v,'reveal')||find(v,'sense')||find(v,'force');
    }
    // Blocked: cheapest way through.
    const pick=find(v,'pick');if(pick)return pick;
    if(p.role===2||p.items.includes('Rotate Tile')){
      for(const t of [here,v])for(const k of [1,2]){
        const keep=s.tiles[t].mask;s.tiles[t].mask=E.spin(keep,k);
        const opens=!E.blocked(here,v);s.tiles[t].mask=keep;
        if(opens){const a=find(t,p.role===2?'hack':'rotate-item',x=>x.turns===k);if(a)return a;}
      }
    }
    const brace=find(v,'brace');if(brace&&s.players.some((q,k)=>k!==id&&q.pos===here))return brace;
    return find(v,'force');
  }

  function playTurn(){
    const s=S();
    for(let guard=0;guard<40;guard++){
      if(s.won||s.lost)return;
      if(s.ap<=0&&!s.pendingTurn)break;
      const a=choose();
      if(!a)break;
      const apBefore=s.ap;
      a.run();
      E.finishCheck();
      if(a.cost>0&&apBefore===s.ap)break; // safety
    }
    const p=s.players[s.active];
    if(!s.won&&!s.lost&&p.role===4&&p.hp){const a=find(p.pos,'shore');if(a)a.run();}
  }
  return {playTurn,goal,choose};
}
module.exports={makeBot};
