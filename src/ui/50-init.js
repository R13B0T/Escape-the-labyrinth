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
    {title:'Explore beyond the walls',art:'stone',body:`Tap a tile next to your portrait. <strong>Move here</strong> along an open corridor, <strong>Reveal tile</strong> to uncover a space behind the wall, or <strong>Force a crossing</strong> for 3 AP through a wall. ${E.trapsHidden()?'<strong>Traps are hidden</strong>: a revealed corridor might be trapped, and you only find out when you step on it. A Torch reveals a tile’s layout, while stepping onto it exposes any trap.':'Red tiles are traps.'} Each corridor can be <strong>searched once</strong> for items.`},
    {title:'Your tokens and the team’s pedestals',art:'pedestal',diagram:exampleTokens,body:`You start with <strong>2 personal tokens</strong>. A <strong>secured pedestal</strong> holds one token from each of <strong>two different players</strong>. Your two tokens can help secure two different pedestals.`},
    {title:'Secure pedestals, open the gate',art:'pedestal',body:`Place your token on a revealed pedestal, or meet a teammate there and choose <strong>Secure with [name]</strong>. A lone token can be knocked loose by a Minotaur. In this ${goal}-player game, secure <strong>${goal} pedestals</strong> to open the gate, then move onto the gate and spend <strong>1 AP per explorer</strong> to leave.`},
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
function expeditionMenu(){
  const routes=[
    ['party','Party','Health, supplies and abilities',roleDialog],
    ['book','Field guide','Actions, characters and items',()=>fieldGuide()],
    ['log','Session log','Review turns and export results',journalDialog],
    ['move',autoAdvance?'Auto-advance events on':'Auto-advance events off','Use quicker animations and advance events automatically',()=>{
      autoAdvance=!autoAdvance;
      try{localStorage.setItem(autoAdvanceKey,autoAdvance?'on':'off');}catch{}
      expeditionMenu();
    }],
    ['sound',soundOn?'Sound on':'Sound off','Dice, footsteps and moving stone',()=>{
      soundOn=!soundOn;
      try{localStorage.setItem(soundKey,soundOn?'on':'off');}catch{}
      enableSound();
      expeditionMenu();
    }]
  ];
  showDialog(`<div class="sheet-heading"><h2>Expedition</h2><button class="icon-btn" id="close-menu" aria-label="Close menu" autofocus>${glyph('close')}</button></div>
    <div class="expedition-menu">${routes.map(([icon,label,detail],i)=>`<button class="menu-entry" data-expedition="${i}">${glyph(icon)}<span><strong>${label}</strong><small>${detail}</small></span>${glyph('move')}</button>`).join('')}</div>`);
  $('dialog').classList.add('guide-sheet');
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
      <li><strong>Pedestals.</strong> One token from each of two different players secures a pedestal. Clearing a Minotaur off a pedestal costs 1 more AP.</li>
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
  selected=Number(btn.dataset.tile);render();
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
  if(state.pendingTurn)selected=state.pendingTurn.tile;
  const after=state.events[0]?.before??state.events[0]?.scene??E.boardScene();
  const changed=before.seen.some((v,i)=>v!==after.seen[i])||before.players.some((v,i)=>v!==after.players[i])||
    before.monsters.some(m=>after.monsters.find(n=>n.id===m.id)?.pos!==m.pos);
  if(changed){
    animating=true;
    document.querySelectorAll('#actions button,#end,.bar button').forEach(b=>{b.disabled=true;});
    try{await animateBoard(before,after);}finally{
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
try{saved=JSON.parse(localStorage.getItem(key));}catch{}
if(saved?.version===4&&saved.tiles?.length===25&&modes[saved.mode]){
  state=E.set(saved);
  selected=player().pos;update();
}else{
  const firstParty=shuffle(roles.map((_,i)=>i)).slice(0,3).map((role,i)=>({name:`Player ${i+1}`,role}));
  start('Standard',firstParty,true);
}
