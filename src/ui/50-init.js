function opening(step=0,firstRun=false){
  const p=player(),m=E.mode();
  const goal=state.players.length;
  const exampleTokens=`<div class="token-example">
    <div><div class="token-example-dots"><i style="--coin:${color(0)}"></i><i style="--coin:${color(0)}"></i></div><strong>2 tokens in one player’s supply</strong><small>0 pedestals secured</small></div>
    <span class="token-example-arrow" aria-hidden="true">vs</span>
    <div><div class="token-example-dots"><img src="${art('pedestal')}" alt=""><i style="--coin:${color(0)}"></i><i style="--coin:${color(1)}"></i></div><strong>1 token from each of 2 players</strong><small>1 pedestal secured</small></div>
  </div>`;
  const pages=[
    {title:'Find your starting tile',art:'gate',body:`Your numbered portraits stand on the board. The active player is outlined in gold at <strong>${at(p.pos)}</strong>. The green arch at <strong>${at(state.gate)}</strong> is the exit. You control all explorers, one turn at a time.`},
    {title:'Explore beyond the walls',art:'stone',body:`Tap a lit adjacent tile to move (teal) or reveal (gold) for 1 AP. For other actions, switch off Quick taps in Menu. <strong>Move here</strong> along an open corridor, <strong>Reveal tile</strong> to uncover a space behind the wall, or <strong>Force a crossing</strong> for 3 AP through a wall. ${E.trapsHidden()?'<strong>Traps are hidden</strong>: a revealed corridor might be trapped, and you only find out when you step on it. A Torch reveals a tile’s layout, while stepping onto it exposes any trap.':'Red tiles are traps.'} Each corridor can be <strong>searched once</strong> for items.`},
    {title:'Your tokens and the team’s pedestals',art:'pedestal',diagram:exampleTokens,body:`You start with <strong>2 personal tokens</strong>. Tap Place token for 1 AP. Two explorers normally contribute one each. If you hold both remaining tokens, you can finish the final pedestal yourself.`},
    {title:'Secure pedestals, open the gate',art:'pedestal',body:`Place your token on a revealed pedestal, or meet a teammate there and choose <strong>Pair with [name]</strong>. A lone token can be knocked loose by a Minotaur. In this ${goal}-player game, secure <strong>${goal} pedestals</strong> to open the gate, then move onto the gate and spend <strong>1 AP per explorer</strong> to leave.`},
    {title:'The labyrinth is falling',art:'minotaur-token',body:`After every turn, tiles in the gold column rotate. ${m.roundHunt?'Minotaurs hunt after the last explorer in each round.':'Minotaurs move after every turn.'} ${m.charge?'In Expert, Minotaurs charge along clear, revealed corridors at any distance. Otherwise, they track standing explorers <strong>within two steps</strong>, counting across and up or down. Tied explorers are drawn at random.':m.pursuit?'A Minotaur <strong>tracks the nearest standing explorer</strong> within three tiles. Tied explorers are drawn at random.':'On a 5 or 6 it <strong>hunts</strong> the explorer who just finished, if they are one tile away.'} From round <strong>${m.collapseFrom}</strong>, a tremor at the end of each round turns a tile to rubble. At the end of round <strong>${m.rounds}</strong> the labyrinth falls. A downed player who is hit again is lost, while the remaining explorers can still escape.`},
  ];
  const page=pages[step],last=step===pages.length-1;
  function finish(){
    $('dialog').close();
    if(firstRun){state.introStep=null;E.beginTurn();selected=player().pos;update();}
  }
  showDialog(`<section class="opening ${step===0?'opening-entry':''}">${step===0?'<div class="opening-cover" aria-hidden="true"></div>':''}<div class="eyebrow">Quick start · ${step+1} of ${pages.length}</div><h2>${page.title}</h2>
    <div class="opening-main"><img src="${art(page.art)}" alt=""><p>${page.body}</p></div>${page.diagram??''}
    <div class="buttons"><button class="quiet" id="exit-opening">${firstRun?'Skip guide':'Close guide'}</button>
      ${step?`<button class="outline" id="prev-opening">← Back</button>`:''}<button class="gold" id="next-opening" autofocus>${last?(firstRun?'Begin first turn':'Back to board'):'Next →'}</button></div></section>`);
  const advance=n=>{if(firstRun){state.introStep=n;save();}opening(n,firstRun);};
  $('dialog').oncancel=e=>{e.preventDefault();finish();};
  $('exit-opening').onclick=finish;
  if(step)$('prev-opening').onclick=()=>advance(step-1);
  $('next-opening').onclick=()=>last?finish():advance(step+1);
}
function inventoryDialog(){
  const p=player();
  const recalls=state.tiles.map((tile,i)=>{
    if(!tile.tokens.includes(state.active))return '';
    const recall=E.options(i).find(a=>a.type==='recall');
    return `<button class="outline recall-token" data-recall="${i}" ${!recall||recall.disabled?'disabled':''}>Recall from ${at(i)} · 1 AP${tile.tokens.length===2?' · Unsecures':''}</button>`;
  }).join('');
  const cards=p.items.map(name=>`<article class="supply"><img alt="" src="${art(itemCards[name]?.slot)}"><div><strong>${escapeHtml(name)}</strong><p>${escapeHtml(items[name]??'')}</p></div></article>`).join('');
  showDialog(`<div class="sheet-heading"><h2>${escapeHtml(p.name)}’s pack</h2><button class="icon-btn" id="close-pack" aria-label="Close pack">${glyph('close')}</button></div>
    ${cards||'<p>Search a revealed corridor to find supplies.</p>'}
    <p>${E.available(state.active)} personal tokens available</p>${recalls}
    <div class="buttons"><button class="outline" id="inspect-pack">Inspect a tile</button>
    <button class="gold" id="search-pack">Search at ${at(p.pos)}</button></div>`);
  $('dialog-content').querySelectorAll('[data-recall]').forEach(button=>{
    button.onclick=()=>{
      const tile=Number(button.dataset.recall);
      const options=E.options(tile);
      const index=options.findIndex(a=>a.type==='recall'&&!a.disabled);
      if(index<0)return;
      $('dialog').close();
      inspectNext=false;
      selected=tile;
      actions=options;
      performAction(index);
    };
  });
  $('search-pack').onclick=()=>{$('dialog').close();searchHere();};
  $('close-pack').onclick=()=>$('dialog').close();
  $('inspect-pack').onclick=()=>{$('dialog').close();inspectNext=true;announceTurn('Tap a tile to see available actions');};
}
let inspectNext=false;
function expeditionMenu(){
  const routes=[
    ['gate','Expeditions','Campaign, daily maze and collection',()=>expeditionHub()],
    ['mark','New expedition','Choose solo or pass & play',setupDialog],
    ['party',state.solo?'Playing solo':'Playing pass & play',state.solo?'Switch to shared turns':'Control all explorers without handoffs',()=>{
      state.solo=!state.solo;
      save();
      expeditionMenu();
    }],
    ['party','Party','Health, supplies and abilities',roleDialog],
    ['book','Field guide','Actions, characters and items',()=>fieldGuide()],
    ['log','Session log','Review turns and export results',journalDialog],
    ['move',quick?'Quick taps on':'Quick taps off','Tap a lit tile to move or reveal for 1 AP. Switch off to inspect first.',()=>{
      quick=!quick;
      try{localStorage.setItem('maze-quick',quick?'on':'off');}catch{}
      expeditionMenu();
    }],
    ['warp',fast?'Speed · Fast':'Speed · Normal','Change animation speed',()=>{
      fast=!fast;
      try{localStorage.setItem('maze-fast',fast?'on':'off');}catch{}
      expeditionMenu();
    }],
    ['warp','Dice &amp; movement','Rolls, rules and Minotaur paths',rollHistoryDialog],
    ['sound',soundOn?'Sound on':'Sound off','Adaptive music and effects',()=>{
      soundOn=!soundOn;
      try{localStorage.setItem(soundKey,soundOn?'on':'off');}catch{}
      if(!soundOn&&audioContext)audioContext.suspend();
      enableSound();
      expeditionMenu();
    }]
  ];
  showDialog(`<div class="sheet-heading"><h2>Expedition menu</h2><button class="icon-btn" id="close-menu" aria-label="Close menu" autofocus>${glyph('close')}</button></div>
    <div class="expedition-menu">${routes.map(([icon,label,detail],i)=>`<button class="menu-entry" data-expedition="${i}">${glyph(icon)}<span><strong>${label}</strong><small>${detail}</small></span>${glyph('move')}</button>`).join('')}</div>`);
  $('dialog').classList.add('guide-sheet');
  $('dialog-content').insertAdjacentHTML('beforeend',updateControl());
  bindUpdate();
  $('close-menu').onclick=()=>$('dialog').close();
  $('dialog-content').querySelectorAll('[data-expedition]').forEach(button=>{
    button.onclick=routes[Number(button.dataset.expedition)][3];
  });
}
function rulesDialog(){
  const m=E.mode(),T=E.tuning;
  showDialog(`<div class="eyebrow">${state.mode}</div><h2>How to play</h2>
    <p><button class="outline" id="replay-opening">Quick start</button> <button class="outline" id="back-field-guide">Action appendix</button></p>
    <ul>
      <li><strong>Goal.</strong> Secure one pedestal per starting player. Each explorer on the open gate spends 1 AP to leave before the end of round ${m.rounds}.</li>
      <li><strong>Turns.</strong> 4 AP while standing (Over Achiever 5), 1 AP while downed. Move 1, reveal 1, force a crossing ${E.breachCost}, search 1 (once per corridor), rescue ${T.rescueCost}. Bank AP toward crossings and joint placements.</li>
      <li><strong>Pedestals.</strong> Pair two explorers, or use both remaining tokens yourself on the final pedestal. Clearing a Minotaur off a pedestal costs 1 more AP.</li>
      <li><strong>After each turn.</strong> Roll for 1–3 rotations in the gold column (halve a d6, rounding up). ${m.roundHunt?'After the last explorer’s turn, resolve the Minotaur phase before tremors.':'Then move each Minotaur.'} ${E.minotaurRule()} ${m.pursuit?'Draw randomly among equally close explorers.':' '} When the gate opens, the large Minotaur moves twice during its phase.</li>
      <li><strong>Hits.</strong> Dodge a Minotaur on 1 (Adventurer 1–2). A hit costs 1 health. At 0 you are downed. A downed player who is hit again is lost. The rest of the party can keep going.</li>
      <li><strong>Traps.</strong> ${E.trapsHidden()?'Hidden until someone steps on them, then they stay marked and fire on every visit.':'Shown in red once revealed. They fire on every visit.'}</li>
      <li><strong>Tremors.</strong> From round ${m.collapseFrom}, roll a column and row at the end of each round${m.collapsesOpen?` (${m.collapsesOpen} times once the gate opens)`:''}. That tile collapses unless it is the gate or next to it, a secured pedestal, or occupied. Anyone on a tile that holds dodges rubble on 1–3. If too few pedestals survive, the team loses.</li>
      <li><strong>Stars.</strong> ★★★ everyone escapes. ★★ all but one escape, with at least two out. ★ any other escape.</li>
    </ul><div class="buttons"><button class="gold" id="close-rules">Back to game</button></div>`);
  $('replay-opening').onclick=()=>opening();
  $('back-field-guide').onclick=()=>fieldGuide();
  $('close-rules').onclick=()=>$('dialog').close();
}
$('board').onclick=e=>{
  const btn=e.target.closest('[data-tile]');
  if(!btn||animating||state.hold||state.won||state.lost||state.events.length)return;
  if(state.pendingTurn)return;
  const tile=Number(btn.dataset.tile);
  const inspect=inspectNext;
  inspectNext=false;
  if(!inspect&&quick&&!e.shiftKey&&e.detail!==0){
    const options=E.options(tile);
    const index=options.findIndex(a=>!a.disabled&&['move','reveal'].includes(a.type));
    if(index>=0){
      selected=tile;
      actions=options;
      performAction(index);
      return;
    }
  }
  inspectTile(tile);
  $('board').querySelector(`[data-tile="${selected}"]`).focus({preventScroll:true});
};
$('actions').onclick=e=>{
  const button=e.target.closest('[data-action]');
  if(button)performAction(Number(button.dataset.action));
};
async function performAction(index){
  if(animating||state.hold||state.won||state.lost||state.events.length)return;
  const action=actions[index];
  if(!action||action.disabled)return;
  const before=E.boardScene();
  action.run();
  if(action.type==='recall')announceTurn('Token returned · '+at(action.tile)+' unsecured');
  if(action.type==='place'&&state.tiles[action.tile].tokens.length===1)announceTurn('Token placed · 1 of 2');
  if(state.pendingTurn)selected=state.pendingTurn.tile;
  const after=E.boardScene();
  const spin=state.events.find(e=>e.spin)?.spin;
  const changed=spin||before.seen.some((v,i)=>v!==after.seen[i])||before.players.some((v,i)=>v!==after.players[i])||
    before.monsters.some(m=>after.monsters.find(n=>n.id===m.id)?.pos!==m.pos);
  if(changed){
    animating=true;
    document.querySelectorAll('#actions button,#active button,#end,.bar button').forEach(b=>{b.disabled=true;});
    try{await animateBoard(before,after,{spin,focusTile:spin?.tile});}finally{
      animating=false;
      document.querySelectorAll('.bar button').forEach(b=>{b.disabled=false;});
    }
  }
  update();
}
$('end').onclick=endTurn;
$('menu-toggle').onclick=expeditionMenu;
$('new').onclick=setupDialog;
$('brand-mark').innerHTML=glyph('mark');
$('menu-toggle').innerHTML=glyph('menu')+' Menu';
$('view-left').innerHTML=glyph('left');
$('view-right').innerHTML=glyph('right');
$('view-flat').innerHTML=glyph('warp');
$('view-left').onclick=()=>{view.turn-=90;applyView();};
$('view-right').onclick=()=>{view.turn+=90;applyView();};
$('view-flat').onclick=()=>{view.flat=!view.flat;applyView();};
$('export').onclick=()=>{
  const data={mode:state.mode,rules:'v4',players:state.players.map(({name,role,hp,items})=>({name,role:roles[role][0],hp,items})),turn:state.turn,round:round(),gateOpenedOn:state.openTurn,
    escaped:state.won,escapedCount:state.escapedCount??E.escapeCount(),stars:state.stars??0,lost:state.lost,stats:state.stats,log:state.log};
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='labyrinth-playtest.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
};
applyView();
let saved=null;
try{saved=JSON.parse(localStorage.getItem(key)??localStorage.getItem('labyrinth-pass-play-4'));}catch{}
if(saved?.version===4&&saved.tiles?.length===25&&modes[saved.mode]){
  state=E.set(saved);
  state.stream=configureRun(state.chapter,state.daily,state.stream?.value);
  selected=player().pos;update();
}else{
  const firstParty=shuffle(roster().map((_,i)=>i)).slice(0,3).map((role,i)=>({name:`Player ${i+1}`,role}));
  state=E.start("Standard",firstParty,true);
  state.solo=true;
  selected=player().pos;
  render();
  titleScreen();
}

function titleScreen(){
  showDialog(`<section class="title-scene">
    <div class="eyebrow">The halls of Crete</div>
    <h2>Escape the <em>Labyrinth</em></h2>
    <p>Secure the pedestals. Outrun the Minotaur.<br>Reach the gate before the maze falls.</p>
    <button class="gold" id="venture" autofocus>Solo expedition →</button>
    <div class="start-modes"><button class="outline" id="campaign">Campaign</button><button class="outline" id="daily">Daily maze</button></div>
    <button class="outline" id="custom">Choose party &amp; play mode</button>
    <button class="quiet" id="learn">Learn to play</button>${updateControl()}
  </section>`);
  $('dialog').oncancel=e=>e.preventDefault();
  bindUpdate();
  $('venture').onclick=()=>{$('dialog').close();start('Standard',firstPartyForSolo());};
  $('campaign').onclick=()=>expeditionHub();
  $('daily').onclick=()=>expeditionHub('daily');
  $('custom').onclick=setupDialog;
  $('learn').onclick=()=>opening(0,true);
}
function firstPartyForSolo(){
  return state.players.map(({role},i)=>({role,name:'Explorer '+(i+1)}));
}
