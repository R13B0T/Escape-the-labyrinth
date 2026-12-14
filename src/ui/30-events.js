let fast=false,quick=true;
try{
  fast=localStorage.getItem('maze-fast')==='on';
  quick=localStorage.getItem('maze-quick')!=='off';
}catch{}
const eventDuration=ms=>fast?Math.round(ms*.55):ms;

// The engine already resolved these events. Present one batch without replaying
// intermediate scenes or blocking the next explorer's controls.
function resolveEvents(){
  const events=state.events.splice(0);
  if(!events.length)return;
  const rotating=events.some(e=>e.kind.startsWith('Rotation'));
  const turned=new Set(),hunters=new Map(),updates=[];
  const history=state.rollHistory??=[];
  for(const e of events){
    const dice=e.dice?.map(d=>d.label+' '+d.value)??[];
    if(e.roll)dice.unshift((e.rollLabel||'Roll')+' '+e.roll);
    if(dice.length||e.monsterPath||e.rule){
      history.push({turn:e.turn??state.turn,title:e.title,dice,body:e.body,rule:e.rule});
    }
    if(e.spin&&e.kind.startsWith('Rotation'))turned.add(e.spin.tile);
    if(e.monsterPath){
      hunters.set(e.monsterPath.id,e.kind.startsWith('Charge')?'charging':e.kind==='Movement roll'?'roaming':e.kind==='Noise'?'following noise':'tracking');
    }else if(e.kind==='Item card')updates.push('+ '+e.title);
    else if(e.kind==='Item used')updates.push(e.title+' used');
    else if(e.kind==='Cursed item card')updates.push('Cursed · −1 AP next turn');
    else if(e.kind==='Collapse'){
      if(e.scene?.collapsed[e.focusTile]&&!e.before?.collapsed[e.focusTile])updates.push(at(e.focusTile)+' collapsed');
    }else if(e.damage)updates.push(e.targetName+' −'+e.damage+' ♥');
    else if(!e.kind.startsWith('Rotation')&&e.kind!=='Game complete'&&e.kind!=='Game over')updates.push(e.title);
  }
  if(history.length>250)history.splice(0,history.length-250);
  if(rotating){
    const parts=[turned.size+(turned.size===1?' tile':' tiles')+' rotated'];
    for(const [id,status] of hunters)parts.push((id?'Roamer':'Minotaur')+' '+status);
    state.turnSummary=parts.join(' · ');
    if(updates.length)state.turnSummary+=' · '+updates.join(' · ');
  }
  if(!rotating&&updates.length)announceTurn(updates.join(' · '));
  if(!rotating&&!state.hold&&!state.won&&!state.lost){
    const roll=events.find(e=>e.roll)?.roll;
    if(roll)rollOnBoard(roll);
  }
}
function rollHistoryDialog(){
  const rows=(state.rollHistory??[]).slice().reverse().map(e=>`
    <article><strong>Turn ${e.turn} · ${escapeHtml(e.title)}</strong>
    <b>${escapeHtml(e.dice.join(' · '))}</b><p>${escapeHtml(e.body)}</p>
    ${e.rule?`<details><summary>Roll rules</summary><p>${escapeHtml(e.rule)}</p></details>`:''}</article>`).join('');
  showDialog(`<div class="sheet-heading"><h2>Dice &amp; movement</h2><button class="icon-btn" id="close-rolls" aria-label="Close">${glyph('close')}</button></div>
    <div class="roll-history">${rows||'<p>Rolls will appear here as you play.</p>'}</div>`);
  $('close-rolls').onclick=()=>$('dialog').close();
}

function showDialog(content){
  const dlg=$('dialog');
  dlg.oncancel=null;dlg.classList.remove('board-event','guide-sheet','result-sheet');$('dialog-content').innerHTML=content;
  const heading=dlg.querySelector('h2');
  if(heading){heading.id='dialog-heading';dlg.setAttribute('aria-labelledby',heading.id);}
  if(!dlg.open)dlg.showModal();
  dlg.scrollTop=0;
  dlg.querySelector('[autofocus]')?.focus({preventScroll:true});
}

// Roll once in the engine. Animate the resulting rotations together, then follow
// each hunter's actual path. The final HUD is rendered after the last impact.
async function animateSpins(events){
  if(reduceMotion())return;
  const spins=new Map();
  for(const e of events)if(e.spin){
    const {tile,degrees}=e.spin;
    spins.set(tile,(spins.get(tile)||0)+degrees);
  }
  if(spins.size)foley('stone');
  await Promise.all([...spins].map(async ([tile,degrees])=>{
    const slab=face(tile).querySelector('.tile-surface');
    const angle=parseFloat(slab.style.getPropertyValue('--orientation'))||0;
    // Keep a visible full turn for multiples of 360 on the same tile.
    const sweep=degrees%360||360;
    const duration=eventDuration(520+sweep*.45);
    face(tile).animate([{boxShadow:'inset 0 0 0 3px #ffcd7b'},{boxShadow:'inset 0 0 18px #e9b441'}],{duration});
    await slab.animate([0,.22,.78,1].map((t,i)=>({
      transform:`scale(${i===1||i===2?.83:1}) rotateZ(${angle+t*sweep}deg)`
    })),{duration,easing:'ease-in-out',fill:'forwards'}).finished.catch(()=>{});
  }));
}
async function animateTurn(events){
  if(reduceMotion())return;
  await animateSpins(events);
  for(const e of events){
    if(!e.before||!e.scene)continue;
    if(e.monsterPath?.tiles.length){
      const charge=e.kind.startsWith('Charge');
      drawBoard(e.before);
      foley('danger');
      const token=$('board').querySelector('[data-piece="m'+e.monsterPath.id+'"] .pawn');
      if(token)await token.animate([{scale:1},{scale:1.32,filter:'brightness(1.6)'},{scale:1}],{duration:eventDuration(210)}).finished.catch(()=>{});
      let previous=e.before;
      for(const pos of e.monsterPath.tiles){
        const next={...e.scene,monsters:e.scene.monsters.map(m=>m.id===e.monsterPath.id?{...m,pos}:m)};
        drawBoard(next);
        await movePieces(previous,next,charge?155:260);
        previous=next;
      }
    }else if(e.kind==='Collapse'&&e.scene.collapsed[e.focusTile]&&!e.before.collapsed[e.focusTile]){
      await animateBoard(e.before,e.scene,{focusTile:e.focusTile,focusClass:'tremor-target'});
    }
  }
}
function sceneEffects(events){
  if(!events.length)return;
  const opening=events.some(e=>e.kind==='Escape objective');
  const trap=events.find(e=>e.kind==='Trap triggered');
  if(opening)foley('gate');
  if(trap)foley('danger');
  if(reduceMotion())return;
  if(trap&&trap.focusTile!=null){
    face(trap.focusTile)?.animate([{filter:'brightness(2) sepia(1)'},{filter:'brightness(1)'}],{duration:650});
    $('board').animate([0,-4,4,-2,0].map(x=>({translate:x+'px'})),{duration:225});
  }
  if(opening){
    for(const i of E.cells){
      const gate=i===state.gate;
      face(i)?.animate([{filter:'brightness(1)'},{filter:'brightness(2) saturate(1.6)',boxShadow:'0 0 24px #82ffca'},{filter:'brightness(1)'}],
        {delay:E.dist(i,state.gate)*85,duration:gate?1050:460,iterations:gate?2:1});
    }
  }
}
