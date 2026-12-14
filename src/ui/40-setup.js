function setupDialog(chapter=null){
  if(!Number.isInteger(chapter))chapter=null;
  const currentMode=chapter==null?state.mode:chapters[chapter][1];
  const count=state.players.length;
  const draft=Array.from({length:4},(_,i)=>({name:state.players[i]?.name??`Player ${i+1}`,role:null}));
  // Setting up a party must not consume the current daily maze's next roll.
  function randomRoster(){
    const list=roster().map((_,i)=>i);
    for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}
    return list;
  }
  const deck=randomRoster();
  showDialog(`<div class="setup-banner"></div><div class="eyebrow">Expedition setup</div><h2>${chapter==null?'Choose your party':chapters[chapter][0]}</h2>
    <div class="play-style"><label><input type="radio" name="play" id="solo" ${state.solo?'checked':''}> Solo expedition</label><label><input type="radio" name="play" ${state.solo?'':'checked'}> Pass &amp; play</label></div>
    <div class="settings"><label>Explorers<select id="count">${[2,3,4].map(n=>`<option ${n===count?'selected':''}>${n}</option>`).join('')}</select></label>
    <label>Difficulty<select id="difficulty">${Object.keys(modes).map(m=>`<option ${m===currentMode?'selected':''}>${m}</option>`).join('')}</select></label></div>
    <p id="mode-description"></p><p class="hint">Choose unique roles or let fate decide. Solo controls the whole party.</p>
    <div id="seats"></div><label class="teach"><input id="teach" type="checkbox"> Show quick guide</label><div class="buttons"><button class="outline" id="cancel-setup">Back</button>
    <button class="outline" id="draw-remaining">Randomise party</button><button class="gold" id="start-game" disabled>Enter the maze →</button></div>`);
  if(chapter!=null){
    $('difficulty').disabled=true;
    document.querySelector('.setup-banner').replaceWith(document.createRange().createContextualFragment(atlas(chapter)));
  }
  const activeSeats=()=>draft.slice(0,Number($('count').value));
  function drawRole(index){
    const used=new Set(activeSeats().map(seat=>seat.role));
    if(draft[index].role===null)draft[index].role=deck.find(role=>!used.has(role));
  }
  function seats(reveal=[]){
    const players=activeSeats();
    $('seats').innerHTML=players.map((p,i)=>{
      const picked=p.role!==null;
      const card=picked?portrait(p.role,color(i)):'<span class="character-back" aria-hidden="true">◇</span>';
      return `<div class="setup-player ${reveal.includes(i)?'character-revealed':''}">${card}
        <input data-name="${i}" aria-label="Player ${i+1} name" maxlength="22" value="${escapeHtml(p.name)}">
        <select data-role="${i}" aria-label="Explorer ${i+1} role"><option value="">Choose role</option>${roster().map(([name],r)=>`<option value="${r}" ${r===p.role?'selected':''} ${players.some(q=>q!==p&&q.role===r)?'disabled':''}>${name}</option>`).join('')}</select>
        ${picked?`<p>${roles[p.role][1]}</p>`:''}</div>`;
    }).join('');
    const ready=players.every(p=>p.role!==null);
    $('start-game').disabled=!ready;
    $('draw-remaining').textContent=ready?'Shuffle roles':'Draw remaining';
  }
  const description=()=>{
    const mode=$('difficulty').value;
    $('mode-description').textContent=mode==='Expert'?E.expertProfile(activeSeats().length).description:
      chapter==null?modes[mode].description:chapters[chapter][2];
  };
  $('difficulty').onchange=description;$('count').onchange=()=>{description();draft.slice(activeSeats().length).forEach(p=>p.role=null);seats();};
  $('seats').oninput=e=>{if(e.target.matches('[data-name]'))draft[Number(e.target.dataset.name)].name=e.target.value;};
  $('seats').onchange=e=>{
    if(!e.target.matches('[data-role]'))return;
    const i=Number(e.target.dataset.role);
    draft[i].role=e.target.value===''?null:Number(e.target.value);
    seats([i]);
    $('seats').querySelector('[data-role="'+i+'"]').focus({preventScroll:true});
  };
  $('draw-remaining').onclick=()=>{
    if(activeSeats().every(p=>p.role!==null)){draft.forEach(p=>p.role=null);deck.splice(0,deck.length,...randomRoster());}
    const reveal=activeSeats().flatMap((p,i)=>p.role===null?[i]:[]);
    reveal.forEach(drawRole);seats(reveal);
    $('start-game').focus({preventScroll:true});
  };
  $('cancel-setup').onclick=()=>chapter!=null?expeditionHub():state.introStep!=null?titleScreen():$('dialog').close();
  $('start-game').onclick=()=>{
    const party=activeSeats().map(({name,role},i)=>({name:name.trim()||`Player ${i+1}`,role}));
    if(party.some(p=>p.role===null))return;
    const mode=$('difficulty').value;
    $('dialog').close();start(mode,party,$('teach').checked,$('solo').checked,chapter);
  };
  description();seats();
}
