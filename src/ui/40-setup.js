function setupDialog(){
  const currentMode=state.mode;
  const count=state.players.length;
  const draft=Array.from({length:4},(_,i)=>({name:state.players[i]?.name??`Player ${i+1}`,role:null}));
  const deck=shuffle(roles.map((_,i)=>i));
  showDialog(`<div class="setup-banner"></div><div class="eyebrow">Expedition setup</div><h2>Set up a new game</h2>
    <div class="settings"><label>Players<select id="count">${[2,3,4].map(n=>`<option ${n===count?'selected':''}>${n}</option>`).join('')}</select></label>
    <label>Difficulty<select id="difficulty">${Object.keys(modes).map(m=>`<option ${m===currentMode?'selected':''}>${m}</option>`).join('')}</select></label></div>
    <p id="mode-description"></p><p class="hint">Draw one random character per player. Each role appears once in the deck.</p>
    <div id="seats"></div><div class="buttons"><button class="outline" id="cancel-setup">Keep current game</button>
    <button class="outline" id="draw-remaining">Draw remaining</button><button class="gold" id="start-game" disabled>Enter the maze →</button></div>`);
  const activeSeats=()=>draft.slice(0,Number($('count').value));
  function drawRole(index){
    const used=new Set(draft.map(seat=>seat.role));
    if(draft[index].role===null)draft[index].role=deck.find(role=>!used.has(role));
  }
  function seats(reveal=[]){
    const players=activeSeats();
    $('seats').innerHTML=players.map((p,i)=>{
      const picked=p.role!==null;
      const card=picked?portrait(p.role,color(i)):'<span class="character-back" aria-hidden="true">◇</span>';
      return `<div class="setup-player ${reveal.includes(i)?'character-revealed':''}">${card}
        <input data-name="${i}" aria-label="Player ${i+1} name" maxlength="22" value="${escapeHtml(p.name)}">
        ${picked?`<strong class="dealt-role">${roles[p.role][0]}</strong>`:`<button class="outline character-draw" data-draw="${i}">Draw character</button>`}
        ${picked?`<p>${roles[p.role][1]}</p>`:''}</div>`;
    }).join('');
    const ready=players.every(p=>p.role!==null);
    $('start-game').disabled=!ready;
    $('draw-remaining').disabled=ready;
  }
  const description=()=>{$('mode-description').textContent=modes[$('difficulty').value].description;};
  $('difficulty').onchange=description;$('count').onchange=()=>seats();
  $('seats').oninput=e=>{if(e.target.matches('[data-name]'))draft[Number(e.target.dataset.name)].name=e.target.value;};
  $('seats').onclick=e=>{
    const button=e.target.closest('[data-draw]');
    if(!button)return;
    const i=Number(button.dataset.draw);
    drawRole(i);seats([i]);
    ($('seats').querySelector('[data-draw]')??$('start-game')).focus({preventScroll:true});
  };
  $('draw-remaining').onclick=()=>{
    const reveal=activeSeats().flatMap((p,i)=>p.role===null?[i]:[]);
    reveal.forEach(drawRole);seats(reveal);
    $('start-game').focus({preventScroll:true});
  };
  $('cancel-setup').onclick=()=>$('dialog').close();
  $('start-game').onclick=()=>{
    const party=activeSeats().map(({name,role},i)=>({name:name.trim()||`Player ${i+1}`,role}));
    if(party.some(p=>p.role===null))return;
    const mode=$('difficulty').value;
    $('dialog').close();start(mode,party,true);
  };
  description();seats();
}
