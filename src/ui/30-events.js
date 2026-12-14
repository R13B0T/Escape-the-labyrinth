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
      hunters.set(e.monsterPath.id,e.kind.startsWith('Charge')?'charging':e.kind==='Movement roll'?'roaming':'tracking');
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
    state.turnedTiles=[...turned];
  }
  if(updates.length)announceTurn(updates.join(' · '));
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
