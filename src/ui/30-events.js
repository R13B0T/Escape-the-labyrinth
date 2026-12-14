const autoAdvanceKey='labyrinth-auto-advance';
let autoAdvance=false;
try{autoAdvance=localStorage.getItem(autoAdvanceKey)==='on';}catch{}

let fast=false,quick=true;
try{
  fast=localStorage.getItem('maze-fast')==='on';
  quick=localStorage.getItem('maze-quick')!=='off';
}catch{}
const eventDuration=ms=>fast?Math.round(ms*.55):ms;

function enableEventButton(button,notice){
  button.disabled=false;
  button.focus({preventScroll:true});
  if(!autoAdvance)return;
  const stage=button.id;
  const delay=stage==='reveal-card'?400:Math.min(4200,900+notice.body.length*24);
  setTimeout(()=>{
    if(autoAdvance&&state.events[0]===notice&&button.isConnected&&button.id===stage&&!button.disabled)button.click();
  },delay);
}

const trapOutcomes=[
  ['Pressure Plate','trap'],['Falling Stones','trap'],['Roaming Minotaur','minotaur-token']
];
function nextEvent(){
  state.events.shift();
  save();
  if(state.events.length)eventDialog();
  else afterEvents();
}
function showTrapOutcome(notice){
  $('dialog').close();
  $('dialog-content').replaceChildren();
  const panel=$('actions');
  const landed=trapOutcomes.findIndex(([label])=>label===notice.title);
  panel.innerHTML=`<section class="trap-reel" aria-label="Trap outcome">
    <div class="trap-reel-head"><span class="eyebrow">Trap triggered</span>${notice.focusTile!=null?`<strong>${at(notice.focusTile)}</strong>`:''}</div>
    <div class="trap-outcomes" aria-hidden="true">${trapOutcomes.map(([label,slot])=>`<span><img src="${art(slot)}" alt=""><small>${label}</small></span>`).join('')}</div>
    <p class="trap-resolution" role="status"></p>
    <button class="brass" id="event-next" disabled>${state.events[1]?.kind==='Trap dodge roll'?'See dodge roll':'Continue'} →</button>
  </section>`;
  $('end').hidden=true;
  const locked=[...document.querySelectorAll('.bar button:not(:disabled),#active button:not(:disabled),.view-tools button:not(:disabled)')];
  locked.forEach(button=>{button.disabled=true;});
  const choices=[...panel.querySelectorAll('.trap-outcomes > span')],next=$('event-next');
  const highlight=index=>choices.forEach((option,i)=>option.classList.toggle('lit',i===index));
  const land=()=>{
    highlight(landed);
    panel.querySelector('.trap-resolution').textContent=`${notice.title} · ${notice.body}`;
    enableEventButton(next,notice);
  };
  next.onclick=()=>{
    locked.forEach(button=>{button.disabled=false;});
    panel.replaceChildren();
    nextEvent();
  };
  if(reduceMotion()){land();return;}
  (async()=>{
    for(const [beat,delay] of [88,96,108,128,150,170].entries()){
      highlight((Math.max(0,landed)+beat+1)%choices.length);
      await pause(eventDuration(delay));
    }
    land();
  })();
}
function showItemCard(notice){
  const item=itemCards[notice.title];
  const category=notice.kind==='Item used'?'Used · ':notice.title===curse?'Triggers on draw · ':'Single use · ';
  showDialog(`<section class="event item-scene">
    <div class="eyebrow">Relic archive</div>
    <h2>Item inspection</h2>
    ${notice.roll?dieFace(notice.roll,notice.rollLabel??'Rolled'):''}
    <div class="relic-stage"><div class="relic-object${notice.revealed?' is-revealed':''}">
      <div class="relic-face relic-seal" aria-hidden="true"></div>
      <div class="relic-face relic-details ${item?.slot??''}" ${notice.revealed?'':'inert aria-hidden="true"'}>
        <div class="relic-category">${category}${item?.type??'Relic'}</div>
        ${item?`<img class="relic-illustration" src="${art(item.slot)}" alt="">`:`<div class="relic-symbol" aria-hidden="true">${glyph('mark')}</div>`}
        <div class="relic-inscription"><h3>${escapeHtml(notice.title)}</h3><p>${escapeHtml(notice.body)}</p></div>
      </div>
    </div></div>
    ${notice.rule?`<p class="event-rule">${escapeHtml(notice.rule)}</p>`:''}
    <div class="buttons"><button class="brass" id="${notice.revealed?'event-next':'reveal-card'}" autofocus>${notice.revealed?'Continue':'Inspect relic'} →</button></div>
  </section>`);
  const dlg=$('dialog'),button=dlg.querySelector('.buttons button');
  dlg.oncancel=e=>e.preventDefault();
  if(notice.revealed){button.onclick=nextEvent;enableEventButton(button,notice);return;}
  button.disabled=true;
  rollOnBoard().finally(()=>enableEventButton(button,notice));
  button.onclick=async()=>{
    button.disabled=true;
    notice.revealed=true;
    save();
    const relic=dlg.querySelector('.relic-object'),details=relic.querySelector('.relic-details');
    relic.classList.add('is-revealed');
    if(!reduceMotion()){
      const animations=relic.getAnimations();
      if(fast)animations.forEach(animation=>{animation.playbackRate=2;});
      await Promise.all(animations.map(animation=>animation.finished.catch(()=>{})));
    }
    details.inert=false;
    details.removeAttribute('aria-hidden');
    details.setAttribute('role','status');
    details.setAttribute('aria-live','polite');
    button.id='event-next';
    button.textContent='Continue →';
    button.onclick=nextEvent;
    enableEventButton(button,notice);
  };
}
// Resolve the recorded rotation scenes in order without interrupting the board.
async function playRotation(notice){
  $('dialog').close();
  const controls=document.querySelectorAll('.bar,.table');
  controls.forEach(el=>el.inert=true);
  document.body.classList.add('rotating');
  try{
    if(notice.before){
      announceTurn(notice.kind+' · '+at(notice.focusTile)+(notice.spin?' ↻ '+notice.spin.degrees+'°':' · held'));
      await animateBoard(notice.before,notice.scene,notice);
    }else{
      drawBoard(notice.scene,notice.column);
      announceTurn(notice.title+' · '+notice.roll+' rolled');
    }
    await pause(eventDuration(reduceMotion()?180:260));
  }finally{
    controls.forEach(el=>el.inert=false);
    document.body.classList.remove('rotating');
    $('notice').hidden=true;
    if(state.events[0]===notice)nextEvent();
  }
}
function eventDialog(){
  const notice=state.events[0];
  if(notice.kind.startsWith('Rotation')){playRotation(notice);return;}
  const tremor=notice.kind==='Collapse'||notice.kind==='Collapse dodge roll';
  const focusClass=tremor?'tremor-target':undefined;
  if(notice.before||notice.scene)drawBoard(notice.before??notice.scene,notice.column,notice.focusTile,focusClass);
  if(notice.kind==='Trap triggered'||notice.kind==='Trap card'){showTrapOutcome(notice);return;}
  if(notice.card){showItemCard(notice);return;}
  showDialog(`<section class="event">
    <div class="event-head"><span class="eyebrow">${escapeHtml(notice.kind)}</span>${state.events.length>1?`<span class="event-count">${state.events.length} events left</span>`:''}</div>
    <div class="event-art">${notice.image?`<img src="${art(notice.image)}" alt="">`:`${glyph(itemGlyphs[notice.title]??(notice.kind.startsWith('Rotation')?'turn':notice.kind.includes('Trap')?'trap':notice.kind.includes('Pursuit')||notice.kind.includes('Charge')?'bolt':notice.kind==='Collapse'?'force':notice.roll?'warp':'mark'))}`}</div>
    <h2>${escapeHtml(notice.title)}</h2>
    ${notice.roll?dieFace(notice.roll,notice.rollLabel??'Rolled'):''}
    ${notice.dice?.length?`<div class="rotation-dice center">${notice.dice.map(die=>dieFace(die.value,die.label)).join('')}</div>`:''}
    <p class="event-result">${escapeHtml(notice.body)}</p>
    ${notice.checks?.length?`<ul class="rotation-checks">${notice.checks.map(check=>typeof check==='string'? `<li>${escapeHtml(check)}</li>`:
      `<li><strong>${check.tile}</strong><span class="rotation-dice">${check.rowRolls.map((r,i)=>dieFace(r,i===check.rowRolls.length-1?'Row':'Reroll')).join('')}${dieFace(check.roll,'Turn')}</span><span>${escapeHtml(check.result)}</span></li>`).join('')}</ul>`:''}
    ${notice.rule?`<p class="event-rule">${escapeHtml(notice.rule)}</p>`:''}
    <div class="buttons"><button class="gold" id="event-next" autofocus>${state.events.length>1?'Next event':(state.won||state.lost)?'See the result':state.hold?'Next explorer':'Back to board'} →</button></div>
  </section>`);
  $('dialog').oncancel=e=>e.preventDefault();
  const next=$('event-next'),dialog=$('dialog');
  next.disabled=true;
  const boardEvent=notice.column!==undefined||notice.focusTile!==undefined;
  const hasDice=Boolean(dialog.querySelector('[data-roll]'));
  if(boardEvent)dialog.classList.add('board-event');
  const playback=async()=>{
    if(hasDice)await rollOnBoard();
    if(notice.kind.startsWith('Charge')&&!reduceMotion()){
      const path=notice.monsterPath?.tiles??[];
      $('board').classList.add('charge-telegraph');
      for(const tile of path)$('board').querySelector(`[data-tile="${tile}"]`)?.classList.add('telegraph-tile');
      foley('danger');
      try{await pause(eventDuration(270));}finally{$('board').classList.remove('charge-telegraph');}
    }
    if(notice.kind==='Escape objective'||notice.kind==='Game complete')foley('gate');
    if(notice.before&&notice.scene){
      await animateBoard(notice.before,notice.scene,{...notice,focusClass});
      if(!reduceMotion())await pause(eventDuration(160));
    }
  };
  playback().finally(()=>enableEventButton(next,notice));
  next.onclick=nextEvent;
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
