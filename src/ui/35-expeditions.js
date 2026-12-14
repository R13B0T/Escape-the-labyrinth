// Chapter art, rule variations and rewards share the same index.
const chapters=[
  ['Forgotten Halls','Intro','Follow the thread to the gate.','Ariadne’s thread',{}],
  ['Flooded Depths','Intro','Flooded passages leave more dead ends.','Tidal shell',{corridorDeck:{5:5,3:6,7:6,15:1,1:3}}],
  ['Cursed Catacombs','Standard','Traps are visible. No second chances on a hit while down.','Oracle’s amethyst',{trapsHidden:false}],
  ['Ember Vault','Standard','Tremors begin in round two.','Everlasting flame',{collapseFrom:2}],
  ['Shifting Temple','Standard','The maze turns up to six times per turn.','Daedalus gear',{rotationCount:'full'}],
  ['Minotaur’s Domain','Expert','Escape the charging Minotaur before round eight ends.','Crown of horns',{}]
];
const profileKey='labyrinth-campaign-1';
let record={best:[0,0,0,0,0,0],games:0,wins:0,escaped:0,searches:0,daily:{},badges:[],fastest:0};
try{Object.assign(record,JSON.parse(localStorage.getItem(profileKey)));}catch{}
const awards=[
  ['First light','Escape the maze',()=>state.won],
  ['No one behind','Escape with everyone',()=>state.clean],
  ['Untouched','Win without taking a hit',()=>state.won&&!state.stats.hits],
  ['Pathfinder','Reveal the entire board',()=>state.tiles.every(t=>t.seen)],
  ['Daybreak','Win a daily maze',()=>state.daily&&state.won],
  ['Master of Crete','Clear all six chapters',()=>record.best.every(Boolean)]
];
const unlockedCount=()=>[0,2,4].filter(i=>record.best[i]).length;
const roster=()=>roles.slice(0,9+unlockedCount());
const atlas=(id,slot='chapters')=>`<span aria-hidden="true" class="atlas ${slot}" style="background-position:${id%3*50}% ${Math.floor(id/3)*50}%"></span>`;
function today(){
  const d=new Date();
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
function configureRun(chapter,daily,seed){
  E.tuning={...E.defaultTuning(),...chapters[chapter]?.[4]};
  E.rng=Math.random;
  if(!daily)return null;
  // A separate saved stream keeps daily dice deterministic after a reload.
  const stream={value:seed??Number(daily.replaceAll('-',''))};
  E.rng=()=>((stream.value=(Math.imul(1664525,stream.value)+1013904223)>>>0)/4294967296);
  return stream;
}
function finishRecord(){
  if(state.recorded||(!state.won&&!state.lost))return;
  state.recorded=true;
  const rewards=state.rewards=[];
  record.games++;
  record.searches+=state.stats.searches;
  record.escaped+=E.escapeCount();
  if(state.won){
    record.wins++;
    record.fastest=Math.min(record.fastest||Infinity,round());
    if(state.daily)record.daily[state.daily]=Math.max(record.daily[state.daily]||0,state.stars);
    const i=state.chapter;
    if(i!=null){
      if(!record.best[i]){
        rewards.push(chapters[i][3]);
        if(i%2===0)rewards.push(roles[9+i/2][0]+' unlocked');
      }
      record.best[i]=Math.max(record.best[i],state.stars);
    }
  }
  for(const [name,,earned] of awards)if(!record.badges.includes(name)&&earned()){
    record.badges.push(name);rewards.push(name);
  }
  try{localStorage.setItem(profileKey,JSON.stringify(record));}
  catch{rewards.push('Storage unavailable · rewards last this session');}
}
function expeditionHub(tab='campaign'){
  const day=today();
  const tabs={campaign:'Campaign',daily:'Daily',collection:'Collection',stats:'Records'};
  let body='';
  if(tab==='campaign'){
    body=chapters.map(([name,difficulty,rule],i)=>{
      const locked=i>0&&!record.best[i-1];
      return `<button class="chapter" data-chapter="${i}" ${locked?'disabled':''}>${atlas(i)}
        <span><small>${i+1} / 6 · ${difficulty}</small><strong>${name}</strong><small>${locked?'Clear '+chapters[i-1][0]:rule}</small></span>
        <b>${locked?'–':'★'.repeat(record.best[i])||'→'}</b></button>`;
    }).join('');
  }else if(tab==='daily'){
    body=`<div class="daily-cover">${atlas(8)}<div><strong>${day}</strong><p>Standard · 3 explorers</p><p>Medic, Adventurer, Engineer</p></div></div>
      <p>${record.daily[day]?'Best today · '+'★'.repeat(record.daily[day]):'A new maze at local midnight.'}</p>
      <button class="gold" id="daily-start">${record.daily[day]?'Replay':'Play'} daily maze</button>
      <p class="hint">Starting replaces the current expedition.</p>`;
  }else if(tab==='collection'){
    body=`<div class="relics">${chapters.map((c,i)=>`<div class="${record.best[i]?'':'locked'}">${atlas(i+3,'treasures')}${record.best[i]?c[3]:'Chapter '+(i+1)}</div>`).join('')}</div>
      ${roles.slice(9).map(([name,power],i)=>`<div class="chapter ${record.best[i*2]?'':'locked'}">${atlas(i,'treasures')}<span><strong>${name}</strong><small>${record.best[i*2]?power:'Clear chapter '+(i*2+1)}</small></span></div>`).join('')}`;
  }else{
    body=`<div class="records">${[['Expeditions',record.games],['Wins',record.wins],['Explorers out',record.escaped],['Searches',record.searches],['Fastest win',record.fastest?'Round '+record.fastest:'–'],['Daily wins',Object.keys(record.daily).length]].map(([key,value])=>`<div><strong>${value}</strong>${key}</div>`).join('')}</div>
    ${awards.map(([name,goal])=>`<p class="badge">${record.badges.includes(name)?'★':'☆'} <strong>${name}</strong> · ${goal}</p>`).join('')}`;
  }
  showDialog(`<section class="hub"><div class="sheet-heading"><h2>Expeditions</h2><button id="leave-hub" class="icon-btn" aria-label="Close">${glyph('close')}</button></div>
    <div class="hub-tabs">${Object.entries(tabs).map(([key,name])=>`<button data-tab="${key}" aria-pressed="${key===tab}">${name}</button>`).join('')}</div>${body}</section>`);
  const back=()=>state.introStep!=null?titleScreen():$('dialog').close();
  $('leave-hub').onclick=back;
  $('dialog').oncancel=e=>{e.preventDefault();back();};
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>expeditionHub(b.dataset.tab));
  document.querySelectorAll('.hub button[data-chapter]').forEach(b=>b.onclick=()=>setupDialog(Number(b.dataset.chapter)));
  if($('daily-start'))$('daily-start').onclick=()=>startDaily(day);
}
function startDaily(day){
  $('dialog').close();
  start('Standard',[1,3,4].map(role=>({role,name:roles[role][0]})),false,true,null,day);
}
