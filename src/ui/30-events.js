async function animateDice(){
  const dice=[...$('dialog').querySelectorAll('[data-roll]')];
  if(!dice.length||reduceMotion())return;
  const flip=(node,value)=>{
    node.firstElementChild.textContent=dieSymbols[value-1];
    node.querySelector('strong').textContent=value;
  };
  const cosmeticDie=()=>1+crypto.getRandomValues(new Uint8Array(1))[0]%6;
  dice.forEach(node=>{node.classList.add('rolling');flip(node,cosmeticDie());});
  for(const [i,node] of dice.entries()){
    if(i>0)await pause(90);
    for(let beat=0;beat<6;beat++){
      flip(node,cosmeticDie());
      await pause(beat<4?48:75);
    }
    flip(node,Number(node.dataset.roll));
    node.classList.remove('rolling');
    node.classList.add('landed');
  }
}
function eventDialog(){
  const notice=state.events[0];
  if(notice.before)drawBoard(notice.before,notice.column,notice.focusTile);
  else if(notice.scene)drawBoard(notice.scene,notice.column,notice.focusTile);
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
    <div class="event-art">${notice.image?`<img src="${art(notice.image)}" alt="">`:`<span aria-hidden="true">${escapeHtml(notice.icon||'◇')}</span>`}</div>
    <h2>${escapeHtml(notice.title)}</h2>
    ${notice.roll?dieFace(notice.roll,notice.rollLabel??'Rolled'):''}
    ${notice.dice?.length?`<div class="rotation-dice center">${notice.dice.map(die=>dieFace(die.value,die.label)).join('')}</div>`:''}
    <p>${escapeHtml(notice.body)}</p>
    ${notice.checks?.length?`<ul class="rotation-checks">${notice.checks.map(check=>typeof check==='string'? `<li>${escapeHtml(check)}</li>`:
      `<li><strong>${check.tile}</strong><span class="rotation-dice">${check.rowRolls.map((r,i)=>dieFace(r,i===check.rowRolls.length-1?'Row':'Reroll')).join('')}${dieFace(check.roll,'Turn')}</span><span>${escapeHtml(check.result)}</span></li>`).join('')}</ul>`:''}
    ${notice.rule?`<p class="event-rule">${escapeHtml(notice.rule)}</p>`:''}
    <div class="buttons"><button class="gold" id="event-next" autofocus>${state.events.length>1?'Next event':(state.won||state.lost)?'See the result':state.hold?'Pass the iPad':'Back to board'} →</button></div>
  </section>`);
  $('dialog').oncancel=e=>e.preventDefault();
  const next=$('event-next');
  next.disabled=true;
  if(notice.column!==undefined||notice.focusTile!==undefined)$('dialog').classList.add('board-event');
  const playback=async()=>{
    if(!notice.card)await animateDice();
    if(notice.before&&notice.scene){
      await animateBoard(notice.before,notice.scene,notice);
      if(!reduceMotion())await pause(160);
    }
  };
  playback().finally(()=>{next.disabled=false;next.focus({preventScroll:true});});
  next.onclick=()=>{
    state.events.shift();
    save();
    if(state.events.length)eventDialog();
    else afterEvents();
  };
}
function showDialog(content){
  const dlg=$('dialog');
  dlg.oncancel=null;dlg.classList.remove('board-event');$('dialog-content').innerHTML=content;
  const heading=dlg.querySelector('h2');
  if(heading){heading.id='dialog-heading';dlg.setAttribute('aria-labelledby',heading.id);}
  if(!dlg.open)dlg.showModal();
  dlg.scrollTop=0;
  dlg.querySelector('[autofocus]')?.focus({preventScroll:true});
}
