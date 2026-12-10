async function animateDice(){
  const dice=[...$('dialog').querySelectorAll('[data-roll]')];
  if(!dice.length||reduceMotion())return;
  const cosmeticDie=()=>1+crypto.getRandomValues(new Uint8Array(1))[0]%6;
  for(const [i,node] of dice.entries()){
    if(i)await pause(70);
    node.classList.add('rolling');
    const block=node.querySelector('.die-block');
    const motion=block.animate([
      {transform:'translate3d(-18px,-24px,0) rotate(-32deg) rotateX(56deg) scale(.78)'},
      {transform:'translate3d(10px,-21px,0) rotate(110deg) rotateX(20deg)',offset:.35},
      {transform:'translate3d(-4px,4px,0) rotate(276deg) rotateX(-24deg)',offset:.68},
      {transform:'translate3d(1px,-5px,0) rotate(364deg) rotateX(8deg)',offset:.84},
      {transform:'translate3d(0,0,0) rotate(360deg)'}
    ],{duration:610,easing:'ease-out'});
    for(const delay of [45,52,62,75,94,122]){
      paintDie(node,cosmeticDie());
      await pause(delay);
    }
    paintDie(node,Number(node.dataset.roll));
    await motion.finished.catch(()=>{});
    node.classList.remove('rolling');
    node.classList.add('landed');
    foley('die');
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
function eventDialog(){
  const notice=state.events[0];
  if(notice.before)drawBoard(notice.before,notice.column,notice.focusTile);
  else if(notice.scene)drawBoard(notice.scene,notice.column,notice.focusTile);
  if(notice.kind==='Trap triggered'||notice.kind==='Trap card'){showTrapOutcome(notice);return;}
  if(notice.card&&!notice.revealed){
    showDialog(`<section class="event card-draw"><div class="eyebrow">${escapeHtml(notice.kind)}</div><h2>Draw a card</h2>
      ${notice.roll?dieFace(notice.roll,notice.rollLabel??'Rolled'):''}<div class="card-back" aria-hidden="true"><span>◇</span></div>
      <div class="buttons"><button class="gold" id="reveal-card" autofocus>Turn over card →</button></div></section>`);
    $('dialog').oncancel=e=>e.preventDefault();
    if(notice.column!==undefined)$('dialog').classList.add('board-event');
    const reveal=$('reveal-card');
    reveal.disabled=true;
    animateDice().finally(()=>{reveal.disabled=false;reveal.focus({preventScroll:true});});
    reveal.onclick=async()=>{
      reveal.disabled=true;
      if(!reduceMotion())await $('dialog').querySelector('.card-back').animate(
        [{transform:'perspective(400px) rotateY(0)'},{transform:'perspective(400px) rotateY(90deg)'}],
        {duration:220,easing:'ease-in',fill:'forwards'}).finished.catch(()=>{});
      notice.revealed=true;save();eventDialog();
    };
    return;
  }
  showDialog(`<section class="event ${notice.card?'drawn-card':''}">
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
  const next=$('event-next');
  next.disabled=true;
  if(notice.column!==undefined||notice.focusTile!==undefined)$('dialog').classList.add('board-event');
  const result=$('dialog').querySelector('.event-result');
  const playback=async()=>{
    if(!notice.card){
      if((notice.roll||notice.dice?.length)&&!reduceMotion())result.classList.add('pending-result');
      await animateDice();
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
