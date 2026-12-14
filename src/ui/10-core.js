// Escape the Labyrinth: iPad interface. Rules live in engine.js (globalThis.LabyrinthEngine).
const E=globalThis.LabyrinthEngine;
const {roles,roleDirections,modes,items,curse,itemIcon,adjacent,at,shuffle}=E;
const colors=['#e5bb73','#81c7b3','#c799de','#df8c78'];
const $=id=>document.getElementById(id);
const art=name=>globalThis.labyrinthArtwork?.[name]??'';
const escapeHtml=str=>String(str).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const posStyle=id=>id>=9?`background-image:var(--art-treasures);background-position:${(id-9)*50}% 0%`:`background-position:${id%3*50}% ${Math.floor(id/3)*50}%`;
const portrait=(id,color)=>`<span class="portrait" style="--player:${color};${posStyle(id)}" aria-hidden="true"></span>`;
const key='labyrinth-web-1';
let toastTimer;
function announceTurn(message){
  const toast=$('notice');
  toast.textContent=message;
  toast.hidden=false;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>toast.hidden=true,2000);
}
const viewKey='labyrinth-view-1';
let state;
let selected;
let actions=[];
let animating=false;
let view={turn:0,flat:true};
try{view={...view,...JSON.parse(localStorage.getItem(viewKey)||'{}')};}catch{}
const reduceMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const player=()=>E.player();
const round=()=>E.round();
const color=id=>colors[id];

function start(mode,party,teach=false,solo=true,chapter=null,daily=null){
  const stream=configureRun(chapter,daily);
  inspectNext=false;
  state=E.start(mode,party,teach);
  state.solo=solo;
  Object.assign(state,{chapter,daily,stream});
  selected=player().pos;
  update();
}
function applyView(){
  $('stage').style.setProperty('--turn',view.turn+'deg');
  $('stage').classList.toggle('flat',view.flat);
  $('view-flat').setAttribute('aria-pressed',String(view.flat));
  try{localStorage.setItem(viewKey,JSON.stringify(view));}catch{}
}
function handoff(){
  if(state.solo){
    $('dialog').close();
    state.hold=false;
    E.beginTurn();
    selected=player().pos;
    update();

    return;
  }
  showDialog(`<div class="eyebrow">Round ${round()} of ${E.mode().rounds} · Next explorer</div><h2>${escapeHtml(player().name)}’s turn</h2><div class="active">${portrait(player().role,color(state.active))}<p>${roles[player().role][0]}<br>${roles[player().role][1]}</p></div><div class="buttons"><button class="gold" id="ready" autofocus>Begin turn →</button></div>`);
  $('dialog').oncancel=e=>e.preventDefault();
  $('ready').onclick=()=>{state.hold=false;E.beginTurn();selected=player().pos;$('dialog').close();update();};
}

// ---------- Board ----------
function inShore(i){
  const s=state.engineer;
  if(!s)return false;
  return Math.abs(s.tile%5-i%5)<=1&&Math.abs(Math.floor(s.tile/5)-Math.floor(i/5))<=1;
}
function boardHtml(scene=E.boardScene(),column=state.column){
  const current=scene.players[scene.active];
  const inPlay=current!=null&&!state.hold&&!state.won&&!state.lost&&!state.events.length&&!state.pendingTurn;
  const routes=new Map(inPlay?adjacent[current].filter(tile=>tile>=0).map(tile=>[tile,E.options(tile).find(a=>['move','reveal'].includes(a.type)&&!a.disabled)?.type]):[]);

  return state.tiles.map((t,i)=>{
    const ids=scene.players.map((pos,id)=>pos===i?id:null).filter(id=>id!==null);
    const here=scene.monsters.filter(m=>m.pos===i);
    const type=E.tileType(i,scene);
    const pieces=ids.map(id=>{
      const p=state.players[id];
      return `<span class="piece" data-piece="p${id}"><span class="shadow"></span><span class="stand"><span title="${escapeHtml(p.name)}" class="pawn ${p.hp?'':'downed'}" style="--player:${color(id)};${posStyle(p.role)}"><span class="pawn-id">${id+1}</span></span></span></span>`;
    }).join('');
    const monsters=here.map(m=>`<span class="piece" data-piece="m${m.id}"><span class="shadow"></span><span class="stand"><span class="pawn monster" title="${E.monsterName(m)}"><img alt="" src="${art('minotaur-token')}"></span></span></span>`).join('');
    const showFace=type!=='hidden'&&type!=='collapsed';
    const turns=scene.turns?.[i]??0;
    const path=showFace?'<span class="ground"></span>'+adjacent[i].map((_,d)=>{
      return scene.masks[i]&(1<<((d+turns)%4))?`<span class="road ${'nesw'[d]}"></span>`:'';
    }).join(''):'';
    const braces=showFace?adjacent[i].map((b,d)=>b>=0&&scene.links[E.edge(i,b)]?`<span class="road ${'nesw'[d]} braced"></span>`:'').join(''):'';
    const icon=['pedestal','gate','trap'].includes(type)?`<img class="tile-icon" alt="" src="${art(type)}">`:'';
    const tokens=scene.tokens[i], marks=tokens.map(id=>`<i style="--player:${color(id)}"></i>`).join('');
    const searched=showFace&&scene.searched?.[i]?'<span class="searched" title="Searched">⌕</span>':'';
    const occupants=[...ids.map(id=>state.players[id].name),...here.map(E.monsterName)];
    const kindLabel={floor:'corridor',hidden:'unexplored',collapsed:'collapsed rubble'}[type]??type;
    const label=`${at(i)}, ${kindLabel}${type==='pedestal'?`, ${tokens.length} of 2 tokens placed, ${tokens.length===2?'secured':'unsecured'}`:''}${occupants.length?', '+occupants.join(', '):''}`;
    const cls=['tile',type,i===selected&&'selected',i===current&&'current',adjacent[current]?.includes(i)&&'neighbor',tokens.length===2&&'secured',
      scene.open&&'open',routes.get(i)&&'route-'+routes.get(i),i%5===column&&'in-column',inShore(i)&&type!=='collapsed'&&'shored'].filter(Boolean).join(' ');
    return `<button data-tile="${i}" class="${cls}" aria-pressed="${i===selected}" aria-label="${escapeHtml(label)}"><span class="side s"></span><span class="side n"></span><span class="side e"></span><span class="side w"></span><span class="face"><span class="tile-surface" style="--orientation:${turns*90}deg">${path}${icon}</span>${braces}<span class="tokens">${marks}</span>${searched}</span><span class="pawn-wrap ${occupants.length>2?'crowded':''}">${pieces}${monsters}</span></button>`;
  }).join('');
}
function drawHuntWarnings(){
  const targets=new Set(),lanes=new Map();
  if(!state.hold&&!state.won&&!state.lost&&!state.events.length){
    for(const monster of state.monsters){
      for(const target of E.pursuitTargets(monster)){
        targets.add(target.explorer.pos);
        if(!target.path)continue;
        const axis=Math.floor(monster.pos/5)===Math.floor(target.explorer.pos/5)?'across':'down';
        for(const tile of [monster.pos,...target.path]){
          if(!lanes.has(tile))lanes.set(tile,new Set());
          lanes.get(tile).add(axis);
        }
      }
    }
  }
  const warning=$('pursuit-warning');
  warning.hidden=!targets.size;
  warning.textContent=lanes.size?'↯ Charge lane':'↯ In pursuit range';
  for(const tile of targets){
    const button=$('board').querySelector(`[data-tile="${tile}"]`);
    button.classList.add('pursuit-target');
    button.setAttribute('aria-label',`${button.getAttribute('aria-label')}, possible Minotaur ${lanes.has(tile)?'charge':'pursuit'} target`);
  }
  for(const [tile,axes] of lanes){
    const surface=face(tile);
    for(const axis of axes){
      const marker=document.createElement('span');
      marker.className=`charge-lane ${axis}`;
      marker.setAttribute('aria-hidden','true');
      surface.append(marker);
    }
  }
}
function drawBoard(scene,column=scene?.column??state.column,target,focusClass='rotation-target'){
  $('board').innerHTML=boardHtml(scene??E.boardScene(),column);
  if(scene)$('pursuit-warning').hidden=true;
  else drawHuntWarnings();
  document.querySelectorAll('.columns span').forEach((span,i)=>span.classList.toggle('rotation-column',i===column));
  document.querySelectorAll('.rows span').forEach((span,i)=>span.classList.toggle('rotation-row',target!==undefined&&Math.floor(target/5)===i));
  const focused=$('board').querySelector(`[data-tile="${target}"]`);
  if(focused){
    focused.classList.add(focusClass);
    if(focusClass==='tremor-target')focused.setAttribute('aria-label',`${focused.getAttribute('aria-label')}, tremor target`);
  }
  $('rotation-marker').innerHTML=`<span class="marker-dot"></span> Rotating column <strong>${String.fromCharCode(65+column)}</strong>`;
}
const face=i=>$('board').querySelector(`[data-tile="${i}"] .face`);
function piecePositions(scene){
  const map=new Map();
  scene.players.forEach((pos,id)=>map.set('p'+id,pos));
  scene.monsters.forEach(m=>map.set('m'+m.id,m.pos));
  return map;
}
// Pieces slide across the board plane with a small hop, so the motion reads correctly at any tilt.
function movePieces(before,after,stepDuration){
  const from=piecePositions(before),to=piecePositions(after);
  const board=$('board'),cell=board.querySelector('.tile').offsetWidth+parseFloat(getComputedStyle(board).columnGap||0);
  const jobs=[];
  for(const piece of board.querySelectorAll('[data-piece]')){
    const a=from.get(piece.dataset.piece),b=to.get(piece.dataset.piece);
    if(a==null||a===b)continue;
    const x=(a%5-b%5)*cell,y=(Math.floor(a/5)-Math.floor(b/5))*cell;
    piece.classList.add('traveling');
    foley('step');
    const duration=eventDuration(stepDuration??(piece.dataset.piece.startsWith('m')?440:240));
    jobs.push(piece.animate([
      {transform:`translate3d(${x}px,${y}px,0)`},
      {transform:`translate3d(${x/2}px,${y/2}px,${cell*.35}px)`,offset:.5},
      {transform:'translate3d(0,0,0)'}],{duration,easing:'cubic-bezier(.35,.05,.38,1)'}).finished.catch(()=>{}).finally(()=>piece.classList.remove('traveling')));
  }
  return Promise.all(jobs);
}
async function animateBoard(before,after,{column=before.column??state.column,focusTile,spin,monsterPath,focusClass}={}){
  drawBoard(before,column,focusTile,focusClass);
  if(reduceMotion()||!after){drawBoard(after??before,column,focusTile,focusClass);return;}
  const lift=`translateZ(calc(var(--depth) + ${$('board').offsetWidth*.06}px))`;
  const revealed=after.seen.map((v,i)=>v&&!before.seen[i]&&!after.collapsed?.[i]?i:-1).filter(i=>i>=0);
  if(revealed.length){
    // Flip the slab like a real tile: lift, turn over, land.
    await Promise.all(revealed.map(i=>face(i).animate([{transform:'translateZ(var(--depth)) rotateY(0)'},{transform:`${lift} rotateY(90deg)`}],{duration:eventDuration(140),easing:'ease-in',fill:'forwards'}).finished.catch(()=>{})));
    drawBoard({...after,players:before.players,monsters:before.monsters},column,focusTile,focusClass);
    await Promise.all(revealed.map(i=>face(i).animate([{transform:`${lift} rotateY(-90deg)`},{transform:'translateZ(var(--depth)) rotateY(0)'}],{duration:eventDuration(160),easing:'ease-out'}).finished.catch(()=>{})));
  }
  const fallen=after.collapsed?.map((v,i)=>v&&!before.collapsed?.[i]?i:-1).filter(i=>i>=0)??[];
  if(fallen.length){
    foley('stone');
    await Promise.all(fallen.map(i=>{
      const tile=$('board').querySelector(`[data-tile="${i}"]`);
      return tile.animate([{transform:'translateZ(0)',opacity:1},{transform:'translateZ(4px) rotateZ(2deg)',offset:.2},{transform:'translateZ(-3px) rotateZ(-2deg)',offset:.35},{transform:'translateZ(-90px) rotateX(8deg)',opacity:0}],{duration:eventDuration(900),easing:'ease-in',fill:'forwards'}).finished.catch(()=>{});
    }));
  }
  if(spin){
    foley('stone');
    const surface=face(spin.tile)?.querySelector('.tile-surface');
    const start=(before.turns?.[spin.tile]??0)*90;
    const angle=fraction=>`rotateZ(${start+spin.degrees*fraction}deg)`;
    if(surface)await surface.animate([{transform:angle(0)},
      {transform:`scale(1.13) ${angle(.15)}`,offset:.2},{transform:`scale(1.13) ${angle(.85)}`,offset:.8},
      {transform:angle(1)}],
      {duration:eventDuration(Math.min(720,290+Math.abs(spin.degrees)*.75)),easing:'ease-in-out',fill:'forwards'}).finished.catch(()=>{});
  }
  if(monsterPath?.tiles.length>1){
    let previous=before;
    for(const pos of monsterPath.tiles){
      const next={...after,monsters:after.monsters.map(m=>m.id===monsterPath.id?{...m,pos}:m)};
      drawBoard(next,column,pos);
      await movePieces(previous,next,240);
      previous=next;
    }
  }else{
    drawBoard(after,column,focusTile,focusClass);
    await movePieces(before,after);
  }
}

// ---------- Panels ----------
function itemCount(p){return `${p.items.length} ${p.items.length===1?'item':'items'}`;}
function inventory(p){
  const counts=new Map();
  for(const item of p.items)counts.set(item,(counts.get(item)??0)+1);
  return Array.from(counts,([item,count])=>count===1?item:`${item} ×${count}`).join(', ');
}
function tokenDots(id){
  const n=E.available(id);
  return `<span class="reserve-tokens" style="--player:${color(id)}" aria-label="${n} of 2 personal tokens available">${[0,1].map(j=>`<i class="${j<n?'':'spent'}"></i>`).join('')}</span>`;
}
function hearts(q){
  if(!E.inMaze(q))return `<strong>${q.escaped?'Escaped':'Lost'}</strong>`;
  return `<span class="hearts" aria-label="${q.hp} of 5 health">${'♥'.repeat(q.hp)}<span class="empty">${'♥'.repeat(5-q.hp)}</span></span>`;}
function roleDialog(){
  showDialog(`<h2>The party</h2><div class="role-guide">${state.players.map((p,i)=>`<section>${portrait(p.role,color(i))}<div><strong>${escapeHtml(p.name)} · ${roles[p.role][0]}</strong> ${hearts(p)}<p>${roles[p.role][1]}</p><p>${roleDirections[p.role]}</p><p>${tokenDots(i)} <strong>${E.available(i)} personal tokens left</strong></p><p class="item-count"><strong>${itemCount(p)}</strong>${p.items.length?' · '+inventory(p):''}</p></div></section>`).join('')}</div>
    <div class="buttons"><button class="gold" id="close-guide" autofocus>Back to board</button></div>`);
  $('close-guide').onclick=()=>$('dialog').close();
}
function journalDialog(){
  showDialog(`<h2>Session log</h2><div class="log-list">${state.log.slice(-40).reverse().map(r=>`<p><strong>Turn ${r.turn}</strong> · ${escapeHtml(r.message)}</p>`).join('')}</div>
  <div class="buttons"><button class="outline" id="download-log">Download full log</button><button class="gold" id="close-log" autofocus>Back to board</button></div>`);
  $('download-log').onclick=()=>$('export').click();
  $('close-log').onclick=()=>$('dialog').close();
}
function tileAdvice(i){
  const t=state.tiles[i];
  if(state.pendingTurn)return 'The curse demands it: turn this tile left or right before doing anything else.';
  if(t.collapsed)return 'Rubble. Nobody can enter or cross this tile again.';
  const from=player().pos;
  if(adjacent[from].includes(i)&&(t.seen?E.blocked(from,i):!E.floorOpening(from,i))){
    const contributor=state.contributions[E.edge(from,i)];
    if(contributor===state.active)return 'You’ve paid your share. A different explorer can finish this passage for 1 AP.';
    if(contributor!==undefined)return 'Finish bracing for 1 AP to open this passage permanently.';
    if(state.players.some((p,id)=>id!==state.active&&E.inMaze(p)&&p.pos===from))return 'Start bracing for 1 AP while your teammate shares your tile. A different explorer can finish for 1 AP.';
    return 'Bring a teammate onto your tile to start bracing this blocked passage.';
  }
  if(state.openTurn&&i===state.gate)return 'Stand on the open gate and spend 1 AP to leave.';
  if(state.openTurn&&i!==state.gate)return `Gate open at ${at(state.gate)}. Save 1 AP to leave once you reach it.`;
  if(t.seen&&t.kind==='pedestal'){
    if(t.tokens.length===2)return 'Secured';
    if(player().pos!==i)return t.tokens.length+'/2 tokens · Stand here to place';
    if(state.ap===0)return 'Out of AP';
    const last=E.secureCount()===state.players.length-1;
    if(E.options(i).some(a=>a.type==='place')){
      if(t.tokens.length)return '1/2 · Ready to secure';
      return last&&E.available(state.active)===2?'Final pedestal · Place both, one at a time':'0/2 tokens';
    }
    if(actions.some(a=>a.type==='secure'))return 'Secure together';
    if(E.monstersAt(i).length)return 'Clear the Minotaur or bring a teammate';
    if(t.tokens.includes(state.active))return 'Your token is here · Another explorer must finish';
    if(!E.available(state.active))return 'No tokens left · Recall a loose token';
    return 'Waiting for a teammate';
  }
  if(!t.seen)return 'Reveal from an open edge';
  if(t.searched&&player().pos===i)return 'This corridor has already been searched.';
  if(player().pos===i&&quick)return '✧ Reveal · ◆ Move · 1 AP';
  if(player().pos===i)return 'Tap a neighbouring tile to move, reveal it, or force a crossing.';
  return '';
}
function resultHtml(){
  const n=state.players.length;
  if(state.won){
    const s=state.stars,count=state.escapedCount;
    return `<div class="result">${atlas(6)}<div class="eyebrow">Escaped</div><h2>${s===3?'Everyone escaped!':count===1?'One explorer escaped':'Survivors escaped!'}</h2>
      <div class="stars" aria-label="${s} of 3 stars">${'★'.repeat(s)}<span class="off">${'★'.repeat(3-s)}</span></div>
      <dl><dt>Round</dt><dd>${round()} of ${E.mode().rounds}</dd><dt>Escaped</dt><dd>${count} of ${n} explorers</dd><dt>Left behind or lost</dt><dd>${n-count} of ${n}</dd></dl>
      <button class="brass" id="again-result">Play again</button></div>`;
  }
  const L=state.lost;
  return `<div class="result">${atlas(7)}<div class="eyebrow">The labyrinth wins</div><h2>The maze has fallen</h2><p class="hint">${escapeHtml(L.reason)}</p>
    <dl><dt>Pedestals</dt><dd>${L.secured} of ${n} secured</dd><dt>At the gate</dt><dd>${L.atGate} of ${n} players</dd><dt>Survived to</dt><dd>Round ${L.round} of ${E.mode().rounds}</dd><dt>Gate</dt><dd>${state.openTurn?'Opened':'Never opened'}</dd></dl>
    <button class="brass" id="again-result">Try again</button></div>`;
}
function showResult(){
  showDialog(`${resultHtml()}<div class="buttons"><button class="quiet" id="review-board" autofocus>Review board</button></div>`);
  $('dialog').classList.add('result-sheet');
  const again=$('again-result');
  if(state.daily){again.textContent='Replay daily maze';again.onclick=()=>startDaily(state.daily);}
  else if(state.chapter!=null){
    again.textContent=state.won?'Campaign →':'Retry chapter';
    again.onclick=()=>state.won?expeditionHub():setupDialog(state.chapter);
  }else again.onclick=()=>setupDialog();
  again.insertAdjacentHTML('beforebegin',`<div class="earned">${(state.rewards||[]).map(value=>`<span>✦ ${escapeHtml(value)}</span>`).join('')}</div>`);
  again.insertAdjacentHTML('afterend','<button class="quiet" id="records">View records</button>');
  $('records').onclick=()=>expeditionHub('stats');
  $('review-board').onclick=()=>$('dialog').close();
}
// Inspection changes only the selected tile and its action panel.
function inspectTile(tile){
  for(const i of [selected,tile]){
    const node=$('board').querySelector('[data-tile="'+i+'"]');
    node.classList.toggle('selected',i===tile);
    node.setAttribute('aria-pressed',String(i===tile));
  }
  selected=tile;
  renderActions();
}
// Search always acts on the explorer's position, even while inspecting another tile.
function searchHere(){
  if(animating||state.events.length||state.hold||state.won||state.lost)return;
  const pos=player().pos;
  const options=E.options(pos);
  const index=options.findIndex(a=>a.type==='search');
  if(index<0||options[index].disabled){
    const reason=state.pendingTurn?'Finish rotating the tile first.':
      state.control!==null?'Finish guiding your teammate first.':
      !player().hp?'Revive this explorer to search.':
      state.tiles[pos].kind!=='floor'?'Move to a corridor to search.':
      state.tiles[pos].searched?'Already searched. Try another corridor.':'Search needs 1 AP.';
    announceTurn(reason);
    return;
  }
  inspectNext=false;
  selected=pos;
  actions=options;
  performAction(index);
}
function renderActions(){
  const t=state.tiles[selected];
  actions=E.options(selected).filter(a=>a.type!=='search'&&a.type!=='place');
  const desc={floor:'Corridor',hidden:'Unexplored tile',collapsed:'Rubble',trap:'Sprung trap',pedestal:'Pedestal',gate:'Gate'}[E.tileType(selected)];
  const actionButtons=actions.map((a,i)=>`<button class="action ${a.type==='force'?'danger':''}" data-action="${i}" ${a.disabled?'disabled':''}><span class="action-symbol" aria-hidden="true">${glyph(actionIcons[a.type]??'mark')}</span><span class="action-name">${escapeHtml(a.type==='secure'?a.label.replace('Secure with','Pair with'):a.label)}</span><small>${a.price||'Free'}</small></button>`).join('');
  const info=state.pendingTurn?'Choose a direction':state.control!==null?`Tap a connected tile next to ${escapeHtml(state.players[state.control].name)}.`:t.kind==='pedestal'&&t.seen?tileAdvice(selected):searchStatus(t)||tileAdvice(selected);
  $('actions').innerHTML=state.won||state.lost?`<div class="finished-action"><strong>${state.won?`${state.escapedCount}/${state.players.length} escaped`:'Expedition ended'}</strong><button class="outline" id="see-result">See result</button></div>`
    :`<div class="action-heading"><p class="selected-help ${desc==='Pedestal'?'pedestal-help':''}"><strong>${at(selected)} · ${desc}</strong><span>${info}</span></p><button class="icon-btn" id="action-help" aria-label="Explain actions">${glyph('book')}</button></div>
      <div class="action-list">${actionButtons||'<p class="hint"></p>'}</div>
      ${actions.length>2?`<button class="quiet more-actions" id="more-actions">All ${actions.length} actions →</button>`:''}`;
  $('action-help')?.addEventListener('click',()=>fieldGuide('actions',actions.map(a=>a.type)));
  $('more-actions')?.addEventListener('click',()=>{
    showDialog(`<div class="sheet-heading"><h2>${at(selected)} · ${desc}</h2><button class="icon-btn" id="close-actions" aria-label="Close actions">${glyph('close')}</button></div><div class="action-list sheet-actions">${actionButtons}</div>`);
    $('dialog').classList.add('guide-sheet');
    $('close-actions').onclick=()=>$('dialog').close();
    $('dialog-content').querySelector('.sheet-actions').onclick=e=>{
      const button=e.target.closest('[data-action]:not(:disabled)');
      if(button){$('dialog').close();performAction(Number(button.dataset.action));}
    };
  });
  $('see-result')?.addEventListener('click',showResult);
}
function render(){
  if(state.pendingTurn)selected=state.pendingTurn.tile;
  const p=player(),active=state.active,m=E.mode(),r=round();
  drawBoard();
  $('turn-summary').textContent=state.turnSummary||'';
  $('turn-summary').hidden=!state.turnSummary;
  const huntClock=$('hunt-clock');
  const remaining=1+state.players.slice(state.active+1).filter(E.inMaze).length;
  huntClock.hidden=!m.roundHunt||state.won||Boolean(state.lost);
  huntClock.textContent=remaining===1?'Hunt after this turn':`Hunt in ${remaining} turns`;
  huntClock.classList.toggle('due',remaining===1);
  $('mode').textContent=state.daily?'Daily':state.chapter!=null?'Ch. '+(state.chapter+1):state.mode;
  document.body.dataset.chapter=state.chapter??'';
  document.body.classList.toggle('escape-run',Boolean(state.openTurn&&!state.won&&!state.lost));
  $('stage').style.setProperty('--district',state.chapter!=null?`${state.chapter%3*50}% ${Math.floor(state.chapter/3)*50}%` : '0 0');
  $('mission').textContent=state.openTurn?`Rally at gate ${at(state.gate)}`:`Secure pedestals · ${E.secureCount()}/${state.players.length}`;
  $('round').textContent=`Round ${r} of ${m.rounds}`;
  $('round').classList.toggle('warn',r>=m.rounds-1&&!state.won&&!state.lost);
  const totalAP=p.hp?4+Number(p.role===7||(p.role===11&&r%2===1)):1;
  $('ap').innerHTML=state.won?'Escaped':state.lost?'Game over':state.hold?'Next explorer':!E.inMaze(p)?'Turn ended':`${Array.from({length:Math.max(totalAP,state.ap)},(_,i)=>`<i class="${i<state.ap?'':'spent'}"></i>`).join('')} <span>${state.ap} AP</span>`;
  const search=E.options(p.pos).find(a=>a.type==='search');
  const canSearch=search&&!search.disabled;
  $('active').innerHTML=`
    ${portrait(p.role,color(active))}
    <div class="identity"><h3>${escapeHtml(p.name)}</h3><p>${roles[p.role][0]} · ${at(p.pos)}${p.hp?'':' · Downed'}</p></div>
    <div class="vitals">${hearts(p)}<div>${tokenDots(active)}</div></div>
    <div class="tools">
      <button id="search-here" class="${canSearch?'available':''}" aria-label="Search for an item at ${at(p.pos)}">${glyph('search')} Search <small>${canSearch?'1 AP':state.tiles[p.pos].searched?'Done':'Info'}</small></button>
      <button id="pack">${glyph('log')} Items · ${p.items.length}</button>
      <button id="roles-help">${glyph('bolt')} Ability</button>
    </div>`;
  const shortcut=$('search-here');
  if(state.tiles[p.pos].kind==='pedestal'&&!state.pendingTurn&&state.control===null){
    const place=E.options(p.pos).find(a=>a.type==='place'&&!a.disabled);
    shortcut.classList.toggle('available',Boolean(place));
    shortcut.innerHTML=place?'Place token <small>1 AP</small>':glyph('token')+' Pedestal';
    shortcut.setAttribute('aria-label',place?'Place token for 1 AP':'Show pedestal actions');
    shortcut.onclick=()=>{
      inspectNext=false;
      inspectTile(p.pos);
      if(place){
        actions=E.options(p.pos);
        performAction(actions.findIndex(a=>a.type==='place'));
      }
    };
  }else shortcut.onclick=searchHere;
  $('search-here').disabled=Boolean(state.won||state.lost||state.hold);
  $('roles-help').onclick=abilityDialog;
  $('pack').onclick=inventoryDialog;
  $('party').innerHTML=state.players.map((q,i)=>`<div class="member ${i===active?'is-active':''}" title="${escapeHtml(roles[q.role][1])}">${portrait(q.role,color(i))}<div><strong>${escapeHtml(q.name)}${i===active&&!state.won&&!state.lost?' · Active':''}</strong><small>${roles[q.role][0]} · ${at(q.pos)} ${tokenDots(i)} · ${itemCount(q)}</small>${q.curseAP?'<small class="curse-status">Clinging Idol · −1 AP next turn</small>':''}${q.items.length?`<small>${inventory(q)}</small>`:''}</div>${hearts(q)}</div>`).join('');
  renderActions();
  $('end').disabled=state.hold||state.won||Boolean(state.lost)||state.introStep!=null||Boolean(state.pendingTurn);
  $('end').hidden=Boolean(state.won||state.lost);
  // Escape progress and the collapse track.
  const n=state.players.length,secured=E.secureCount(),left=E.pedestalsLeft();
  const found=state.tiles.filter(t=>t.seen&&t.kind==='pedestal'&&!t.collapsed).length;
  const doom=Array.from({length:m.rounds},(_,i)=>{const k=i+1;return `<span class="${k<r?'past':k===r?'now':''} ${k>=m.collapseFrom?'quake':''} ${k===m.rounds?'end':''}" title="Round ${k}${k>=m.collapseFrom?' · tremor at the end':''}${k===m.rounds?' · the labyrinth falls':''}">${k===m.rounds?'☠':k}</span>`;}).join('');
  $('progress').innerHTML=`<div class="progress-line">${Array.from({length:n},(_,i)=>`<span class="pip ${i<secured?'done':''}"></span>`).join('')}<strong>${secured}/${n} pedestals secured</strong></div>
    <p>${state.openTurn?`<strong style="color:var(--green)">Gate open</strong> at ${at(state.gate)}. ${E.escapeCount()}/${n} escaped`:`Gate sealed at ${at(state.gate)}`} · ${found} pedestals found · ${left-n} spare left</p>
    <div class="doom" style="--n:${m.rounds}">${doom}</div>
    <p class="doom-legend">Red underline: a tremor collapses a tile at the end of that round${m.collapsesOpen?` (${m.collapsesOpen} once the gate opens)`:''}. ☠ The labyrinth falls.</p>`;
  $('log').innerHTML=state.log.slice(-6).reverse().map(r=>`<p><strong>Turn ${r.turn}</strong> · ${escapeHtml(r.message)}</p>`).join('');
}
function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch{}}
function update(){
  E.finishCheck();
  const effects=state.events.slice();
  resolveEvents();
  finishRecord();
  if(!state.hold&&!state.won&&!state.lost&&!E.inMaze(player())){endTurn();return;}
  if(state.hold&&state.solo&&!state.won&&!state.lost){handoff();return;}
  save();
  render();
  sceneEffects(effects);
  if(state.introStep!=null)opening(state.introStep,true);
  else if(state.won||state.lost)showResult();
  else if(state.hold)handoff();
}
async function endTurn(){
  if(animating)return;
  inspectNext=false;
  $('stage').querySelector('.board-roll')?.remove();
  if(!E.endTurn())return;
  animating=true;
  const controls=document.querySelectorAll('.bar,.table');
  controls.forEach(el=>el.inert=true);
  document.body.classList.add('rotating');
  $('turn-summary').style.visibility='hidden';
  $('notice').hidden=true;
  save();
  try{await animateTurn(state.events);}
  finally{
    controls.forEach(el=>el.inert=false);
    document.body.classList.remove('rotating');
    $('turn-summary').style.visibility='';
    animating=false;
    selected=player().pos;
    update();
  }
}
