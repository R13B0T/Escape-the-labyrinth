async function animateDice(tray){
  const dice=[...tray.querySelectorAll('[data-roll]')];
  for(const node of dice){
    const [x,y]=cubeAngles[Number(node.dataset.roll)];
    const block=node.querySelector('.die-block'),cube=node.querySelector('.die-cube');
    node.classList.remove('awaiting-roll');
    node.classList.add('rolling');
    const hop=block.animate([
      {transform:'translate3d(-46px,-40px,0)'},
      {transform:'translate3d(-19px,3px,0)',offset:.32},
      {transform:'translate3d(-7px,-19px,0)',offset:.53},
      {transform:'translate3d(2px,2px,0)',offset:.74},
      {transform:'translate3d(1px,-5px,0)',offset:.86},
      {transform:'translate3d(0,0,0)'}
    ],{duration:680,easing:'ease-out'});
    const spin=cube.animate([
      {transform:'rotateX(32deg) rotateY(-60deg)'},
      {transform:`rotateX(${720+x}deg) rotateY(${720+y}deg)`}
    ],{duration:680,easing:'cubic-bezier(.12,.5,.43,1)'});
    await Promise.all([hop.finished,spin.finished]).catch(()=>{});
    node.classList.remove('rolling');
    node.classList.add('landed');
    foley('die');
  }
}
async function rollOnBoard(){
  const dialog=$('dialog'),results=[...dialog.querySelectorAll('[data-roll]')];
  if(!results.length)return;
  const tray=document.createElement('div');
  tray.className='board-roll';
  tray.setAttribute('aria-hidden','true');
  for(const die of results){
    const model=die.cloneNode(true);
    if(!reduceMotion())model.classList.add('awaiting-roll');
    model.insertAdjacentHTML('afterbegin',tableDie(Number(die.dataset.roll)));
    tray.append(model);
  }
  const wasBoardEvent=dialog.classList.contains('board-event');
  $('stage').append(tray);
  dialog.classList.add('board-event','table-rolling');
  try{
    if(!reduceMotion())await animateDice(tray);
    await pause(420);
  }finally{
    tray.remove();
    dialog.classList.remove('table-rolling');
    dialog.classList.toggle('board-event',wasBoardEvent);
  }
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
  const locked=[...document.querySelectorAll('.bar button:not(:disabled),.view-tools button:not(:disabled)')];
  locked.forEach(button=>{button.disabled=true;});
  const choices=[...panel.querySelectorAll('.trap-outcomes > span')],next=$('event-next');
  const highlight=index=>choices.forEach((option,i)=>option.classList.toggle('lit',i===index));
  const land=()=>{
    highlight(landed);
    panel.querySelector('.trap-resolution').textContent=`${notice.title} · ${notice.body}`;
    next.disabled=false;
    next.focus({preventScroll:true});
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
      await pause(delay);
    }
    land();
  })();
}
function showItemCard(notice){
  showDialog(`<section class="event item-scene">
    <div class="eyebrow">Relic archive</div>
    <h2>Item inspection</h2>
    ${notice.roll?dieFace(notice.roll,notice.rollLabel??'Rolled'):''}
    <div class="relic-stage"><div class="relic-object${notice.revealed?' is-revealed':''}">
      <div class="relic-face relic-seal" aria-hidden="true">${glyph('mark')}</div>
      <div class="relic-face relic-details" ${notice.revealed?'':'inert aria-hidden="true"'}>
        <div class="eyebrow">${escapeHtml(notice.kind)}</div>
        <div class="relic-symbol" aria-hidden="true">${glyph(itemGlyphs[notice.title]??'mark')}</div>
        <h3>${escapeHtml(notice.title)}</h3><p>${escapeHtml(notice.body)}</p>
      </div>
    </div></div>
    ${notice.rule?`<p class="event-rule">${escapeHtml(notice.rule)}</p>`:''}
    <div class="buttons"><button class="brass" id="${notice.revealed?'event-next':'reveal-card'}" autofocus>${notice.revealed?'Continue':'Inspect relic'} →</button></div>
  </section>`);
  const dlg=$('dialog'),button=dlg.querySelector('.buttons button');
  dlg.oncancel=e=>e.preventDefault();
  if(notice.revealed){button.onclick=nextEvent;return;}
  button.disabled=true;
  rollOnBoard().finally(()=>{button.disabled=false;button.focus({preventScroll:true});});
  button.onclick=async()=>{
    button.disabled=true;
    notice.revealed=true;
    save();
    const relic=dlg.querySelector('.relic-object'),details=relic.querySelector('.relic-details');
    relic.classList.add('is-revealed');
    if(!reduceMotion())await Promise.all(relic.getAnimations().map(animation=>animation.finished.catch(()=>{})));
    details.inert=false;
    details.removeAttribute('aria-hidden');
    details.setAttribute('role','status');
    details.setAttribute('aria-live','polite');
    button.id='event-next';
    button.textContent='Continue →';
    button.onclick=nextEvent;
    button.disabled=false;
    button.focus({preventScroll:true});
  };
}
function eventDialog(){
  const notice=state.events[0];
  if(notice.before)drawBoard(notice.before,notice.column,notice.focusTile);
  else if(notice.scene)drawBoard(notice.scene,notice.column,notice.focusTile);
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
  const hasDice=Boolean(notice.roll||notice.dice?.length);
  if(boardEvent)dialog.classList.add('board-event');
  const result=dialog.querySelector('.event-result'),title=dialog.querySelector('h2');
  const playback=async()=>{
    if(hasDice){
      result.classList.add('pending-result');
      if(notice.kind==='Trap dodge roll')title.textContent='Rolling to dodge…';
      await rollOnBoard();
      title.textContent=notice.title;
      result.classList.remove('pending-result');
    }
    if(notice.kind.startsWith('Charge')&&!reduceMotion()){
      const path=notice.monsterPath?.tiles??[];
      $('board').classList.add('charge-telegraph');
      for(const tile of path)$('board').querySelector(`[data-tile="${tile}"]`)?.classList.add('telegraph-tile');
      foley('danger');
      try{await pause(270);}finally{$('board').classList.remove('charge-telegraph');}
    }
    if(notice.kind==='Escape objective'||notice.kind==='Game complete')foley('gate');
    if(notice.before&&notice.scene){
      await animateBoard(notice.before,notice.scene,notice);
      if(!reduceMotion())await pause(160);
    }
  };
  playback().finally(()=>{
    next.disabled=false;
    next.focus({preventScroll:true});
  });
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
