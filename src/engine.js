// Escape the Labyrinth: rules engine.
// Pure game logic with no DOM access, shared by the iPad build (src/ui.js) and the simulator (sim/).
(function(root){
'use strict';
const E={};

// ---------- Tunable rules ----------
// The simulator overrides these to compare rule sets. The UI uses the defaults.
const defaultTuning=()=>({
  corridorDeck:{5:5,3:5,7:8,15:2,1:1},   // exit mask -> count. 5 straight, 3 corner, 7 T-junction, 15 cross, 1 dead end
  extraExit:false,       // legacy: add a random extra exit to every corridor tile
  pedestalMask:7,        // pedestals have three exits
  gateMask:15,
  rotationCount:'half',  // 'half': roll d6 and halve, rounding up (1–3 rotations). 'full': 1–6 rotations
  searchOncePerTile:true,
  rescueCost:2, rescueHp:2,
  downedHitLoses:true,
  hunt:true,
  safeStarts:true,
  guideRange:1,          // Control Freak: teammate on the same or an adjacent tile. Infinity for legacy.
  collapse:true,
  roundLimit:true,
  enrage:true,
  trapsHidden:null       // null: follow the difficulty. true or false: force.
});
E.tuning=defaultTuning();
E.defaultTuning=defaultTuning;

const roles=[
  ['Control Freak','Spend your AP on one ordinary action for a teammate here or next door. Their role ability is unavailable.'],
  ['Medic','Heal a nearby player by 2, or along a straight connected path by 1. Costs 1 AP. Can revive a downed player.'],
  ['Hacker','Once per turn, rotate your tile or a revealed adjacent tile for 1 AP.'],
  ['Adventurer','Dodge traps, collapses and Minotaur hits on one extra die face.'],
  ['Engineer','Once per turn, shore up for free: your tile and the 8 around it cannot rotate or collapse until your next turn.'],
  ['Treasure Hunter','Find items on a search roll of 3–6.'],
  ['Cursed','Unprotected tiles you enter turn 90°, and you choose the direction. Once per turn, sense an adjacent hidden tile through a wall for free.'],
  ['Over Achiever','Get 5 AP per turn while standing.'],
  ['Minotaur Hunter','Once per turn, spend 2 AP on reusable repellent against a Minotaur on your tile or next to you. It always works, and the large Minotaur is stunned: harmless and still until after its next hunt.'],
  ['Mariner','Start with three Picks. Each opens a permanent crossing for 1 AP.'],
  ['Oracle','Start with three Torches. Each reveals any hidden tile for 1 AP.'],
  ['Courier','Start odd-numbered rounds with one extra AP. Once per turn, send or take a found item with a teammate up to 2 tiles away for 1 AP.'],
  ['Rogue','Once per turn, spend 2 AP to permanently disable a marked trap on your tile or an adjacent tile.']
];
const roleDirections=[
  'Choose Guide, pick a nearby teammate, then choose an action. Your AP pays its usual cost.',
  'Tap a wounded teammate’s tile. Heal works on your tile, next door, or down a straight connected corridor.',
  'Tap your tile or a revealed adjacent tile. Choose Hack and the angle to line up a passage. You can Hack once per turn.',
  'Explore normally. Your dodge bonus is applied automatically and shown on each dodge roll.',
  'Tap your own tile and choose Shore up, usually with your last AP. The braces hold until your next turn starts.',
  'Tap your own corridor tile and choose Search. Find an item on 3–6.',
  'On entry, turn the tile left or right unless it’s shored up. Tap a dark tile next to you to sense it for free.',
  'Spend your five AP exploring, securing a pedestal, or helping a teammate before you end your turn.',
  'Tap a Minotaur on your tile or next to you, then choose Hunter’s repellent.',
  'Select a revealed neighbouring tile to use your Pick.',
  'Inspect any unexplored tile to use a Torch.',
  'Rounds 1, 3, 5 and 7 give you five AP while standing. Tap a teammate up to 2 tiles away, then Courier, to send or take a found item.',
  'Tap Disarm, then a marked trap here or one tile away. Costs 2 AP, once per turn.'
];
// rounds: the labyrinth falls at the end of this round. collapseFrom: first round whose end collapses a tile.
const modes={
  Intro:{description:'One Minotaur that hunts within 1 tile, and hidden traps. The maze starts collapsing after round 6 and falls after round 13.',cap:1,rounds:13,collapseFrom:6,collapses:1,huntRange:1,trapsHidden:true},
  Standard:{description:'Up to two Minotaurs. They track explorers within 3 tiles and roll for speed within 2. Traps are hidden. The maze starts collapsing after round 3 and falls after round 10.',cap:2,rounds:10,collapseFrom:3,collapses:1,huntRange:3,roundHunt:true,pursuit:[1,1,1,2,2,3],trapsHidden:true},
  Expert:{description:'Up to three Minotaurs. They charge along a clear, revealed corridor at any distance. Otherwise they track standing explorers within 2 steps, counting across and up or down and roll for speed. Traps are hidden. The maze collapses from round 2, twice a round once the gate opens, and falls after round 8.',cap:3,rounds:8,collapseFrom:2,collapses:1,collapsesOpen:2,huntRange:2,roundHunt:true,charge:true,pursuit:[1,1,2,2,3,3],trapsHidden:true}
};
const items={
  'Trap Disabler':'Permanently remove a marked trap here or on an adjacent tile. Single use.',
  Pick:'Open a permanent passage into an adjacent revealed tile and cross it. The passage stays open through rotations.', Torch:'Reveal any hidden tile without moving. Traps stay hidden until stepped on.', Repellent:'Repel a Minotaur on your tile or next to you.',
  Medpac:'Heal everyone on your tile by 2. Revives downed players.', 'Rotate Tile':'Rotate your tile or an adjacent tile.'
};
const curse='Clinging Idol';
const itemIcon={'Trap Disabler':'◇',Pick:'⛏',Torch:'✦',Repellent:'♨',Medpac:'✚','Rotate Tile':'⟳',[curse]:'◈'};
const decks={
  trap:[...Array(9).fill(1),...Array(9).fill(2),...Array(6).fill('spawn')],
  item:[...Array(4).fill('Pick'),...Array(4).fill('Torch'),...Array(4).fill('Repellent'),...Array(4).fill('Medpac'),...Array(5).fill('Rotate Tile'),...Array(3).fill('Trap Disabler'),...Array(3).fill(curse)]
};
const breachCost=3;
const movement=[
  {direction:'West',arrow:'←',edge:3},{direction:'North',arrow:'↑',edge:0},
  {direction:'East',arrow:'→',edge:1},{direction:'South',arrow:'↓',edge:2},
  {direction:'Hunt',arrow:'◎',edge:-1},{direction:'Hunt',arrow:'◎',edge:-1}
];
const moveKey='1 West · 2 North · 3 East · 4 South · 5–6 Stay';

// ---------- Helpers ----------
const cells=Array.from({length:25},(_,i)=>i);
const adjacent=cells.map(i=>[i>=5?i-5:-1,i%5<4?i+1:-1,i<20?i+5:-1,i%5?i-1:-1]); // N E S W
const at=i=>String.fromCharCode(65+i%5)+(1+Math.floor(i/5));
const edge=(a,b)=>[Math.min(a,b),Math.max(a,b)].join('-');
const random=n=>Math.floor(E.rng()*n);
const die=()=>1+random(6);
const die5=()=>{const rolls=[];let r;do{r=die();rolls.push(r);}while(r===6);return rolls;}; // 1–5, reroll 6
const spin=(mask,k)=>((mask<<k)|(mask>>(4-k)))&15;
const shuffle=values=>{
  const list=[...values];
  for(let i=list.length-1;i>0;i--){const j=random(i+1);[list[i],list[j]]=[list[j],list[i]];}
  return list;
};
const repeat=(value,n)=>Array(n).fill(value);
const dist=(a,b)=>Math.abs(a%5-b%5)+Math.abs(Math.floor(a/5)-Math.floor(b/5));
const dodgeText=n=>n===1?'1':'1–'+n;
E.rng=Math.random;

Object.assign(E,{random,roles,roleDirections,modes,items,curse,itemIcon,decks,breachCost,movement,moveKey,cells,adjacent,at,edge,die,spin,shuffle,repeat,dist,dodgeText});

let state=null;
E.get=()=>state;
E.set=s=>{state=s;E.state=s;migrate();return s;};

// Use the original party size throughout a run, including after an escape.
const expertProfiles=[2,3,4].map(count=>({
  ...modes.Expert,secondHunter:true,huntRange:count===2?2:3,
  pursuit:count===4?[1,2,2,3,3,3]:[1,1,2,2,3,3],
  noise:count===4,lateCollapse:count===4,
  description:`Two Minotaurs start. They charge along open corridors and track up to ${count===2?2:3} steps. ${count===4?'Faster pursuit, noise tracking and two tremors from round 5. ':''}Escape by round 8.`
}));
E.expertProfile=count=>expertProfiles[count-2];
function mode(){
  const base=state.scaledExpert?E.expertProfile(state.players.length):modes[state.mode];
  return E.tuning.collapseFrom?{...base,collapseFrom:E.tuning.collapseFrom}:base;
}
function tune(){return E.tuning;}
function trapsHidden(){return tune().trapsHidden??mode().trapsHidden;}
E.trapsHidden=trapsHidden;

// ---------- Setup ----------
function startingItems(role){
  return role===9?['Pick','Pick','Pick']:role===10?['Torch','Torch','Torch']:[];
}
// Starting gear precedes all search finds. Use the last matching copy first
// so a free find never spends AP or consumes a role's original equipment.
function itemCost(p,item){return p.items.lastIndexOf(item)<p.starterCount?1:0;}
function start(modeName,party,teach=false){
  const T=tune(), count=party.length;
  const order=shuffle(cells), gate=order[0];
  const tiles=cells.map(()=>({kind:'floor',mask:15,seen:false,tokens:[],trap:false,trapKnown:false,searched:false,collapsed:false}));
  tiles[gate].kind='gate';tiles[gate].seen=true;tiles[gate].mask=T.gateMask;
  for(const i of order.slice(1,count+2)){tiles[i].kind='pedestal';tiles[i].mask=spin(T.pedestalMask,random(4));}
  const floor=order.slice(count+2);
  const deck=shuffle(Object.entries(T.corridorDeck).flatMap(([mask,n])=>repeat(Number(mask),n)));
  floor.forEach((id,i)=>{
    const base=deck[i%deck.length];
    tiles[id].mask=spin(base,random(4))|(T.extraExit?1<<random(4):0);
  });
  // Starting tiles: plain corridors at least two steps from the gate, one player per tile.
  let startPool=T.safeStarts?shuffle(floor.filter(i=>dist(i,gate)>=2)):shuffle(cells);
  if(startPool.length<count)startPool=shuffle(floor);
  const starts=T.safeStarts?startPool.slice(0,count):party.map(()=>startPool[random(startPool.length)]);
  // Traps go on corridor tiles nobody starts on.
  shuffle(floor.filter(i=>!starts.includes(i))).slice(0,6).forEach(i=>{tiles[i].trap=true;});
  const players=party.map((p,i)=>{
    const items=startingItems(p.role);
    return {...p,pos:starts[i],hp:5,items,starterCount:items.length,projects:{},debt:0,curseAP:0};
  });
  players.forEach(p=>{tiles[p.pos].seen=true;});
  if(T.supplied)for(const p of players)p.items.push('Repellent');
  if(T.starMap)for(const t of tiles)if(t.kind==='pedestal')t.seen=true;
  // The large Minotaur starts at least two steps from every player and off the gate.
  const lair=shuffle(cells.filter(i=>i!==gate&&players.every(p=>dist(p.pos,i)>=(T.safeStarts?2:1))));
  const monster=lair[0]??shuffle(cells.filter(i=>players.every(p=>p.pos!==i)))[0];
  state={version:4,events:[],introStep:teach?0:null,mode:modeName,tiles,gate,players,monsters:[{id:0,pos:monster}],nextMonster:1,links:{},contributions:{},
    active:0,turn:1,ap:0,column:random(5),openTurn:0,won:false,lost:null,hold:false,engineer:false,rescued:[],pendingTurn:null,sensed:false,couriered:false,repelled:false,control:null,
    deck:Object.fromEntries(Object.entries(decks).map(([k,v])=>[k,shuffle(v)])),log:[],
    stats:{breaches:0,braced:0,downed:0,revived:0,rotation:0,pedestals:0,collapsed:0,trapsSprung:0,searches:0,items:0,hits:0}};
  // Saves made before scaling retain the original rules and monster positions.
  state.scaledExpert=modeName==='Expert'&&T.scaledExpert!==false;
  if(T.secondHunter||(state.scaledExpert&&E.expertProfile(count).secondHunter)){
    const pos=lair.find(i=>i!==monster);
    if(pos==null)throw Error('Missing second safe lair');
    state.monsters.push({id:state.nextMonster++,pos});
  }
  E.state=state;
  note(`${modeName} game began with ${count} players. The gate is at ${at(gate)}.`);
  if(!teach)beginTurn();
  return state;
}
function migrate(){
  if(state.won&&state.escapedCount==null){
    state.players.forEach(p=>{p.escaped=true;});
    state.escapedCount=state.players.length;
    state.stars=3;
    state.clean=true;
  }
  if(!state)return;
  state.events??=[];
  // Old saves could keep unspent AP after a mid-turn knockout. A lone AP
  // is legitimate if this explorer already began the turn downed.
  if(!state.hold&&player().hp===0&&state.ap>0){
    const startedWithMore=state.log?.some(({turn,message})=>
      turn===state.turn&&/ began their turn with [2-9] AP\.$/.test(message));
    if(state.ap>1||startedWithMore)state.ap=0;
  }
  for(const [id,p] of state.players.entries()){
    if(p.starterCount!=null)continue;
    // Older builds spent the first matching copy. Count prior uses so a
    // found replacement for a spent starter is still free after an upgrade.
    // Untagged saves predate the third Torch and extra Picks.
    const initial=p.role===9?['Pick']:p.role===10?['Torch','Torch']:[];
    p.starterCount=0;
    if(!initial.length)continue;
    const used=(state.log??[]).filter(({turn,message})=>
      (turn-1)%state.players.length===id&&message.startsWith(`${initial[0]} · ${p.name} used ${initial[0]}.`)
    ).length;
    while(p.starterCount<initial.length-used&&p.items[p.starterCount]===initial[0])p.starterCount++;
  }
  state.tiles.forEach(t=>{t.trap??=t.kind==='trap';if(t.kind==='trap'){t.kind='floor';t.trapKnown=true;}t.trapKnown??=false;t.searched??=false;t.collapsed??=false;});
  state.lost??=null;state.pendingTurn??=null;state.control??=null;state.sensed??=false;
  state.stats={collapsed:0,trapsSprung:0,searches:0,items:0,hits:0,...state.stats};
}

const inMaze=p=>!p.lost&&!p.escaped;
function player(){return state.players[state.active];}
// Guiding temporarily changes who acts, never who pays or whose turn it is.
function actor(){return state.players[state.control??state.active];}
E.actor=actor;
function round(){return Math.ceil(state.turn/state.players.length);}
function note(message){state.log.push({turn:state.turn,message});}
function boardScene(){
  if(E.headless)return null;
  return {
    active:state.active,open:state.openTurn,column:state.column,
    masks:state.tiles.map(t=>t.mask),turns:state.tiles.map(t=>t.turns??0),seen:state.tiles.map(t=>t.seen),
    collapsed:state.tiles.map(t=>t.collapsed),trapKnown:state.tiles.map(t=>t.trapKnown),searched:state.tiles.map(t=>t.searched),
    tokens:state.tiles.map(t=>[...t.tokens]),links:{...state.links},
    players:state.players.map(p=>inMaze(p)?p.pos:null),monsters:state.monsters.map(m=>({...m}))
  };
}
function announce(kind,title,body,details={}){
  if(E.headless){note(`${title} · ${body}`);return;}
  state.events.push({kind,title,body,turn:state.turn,scene:boardScene(),...details});
  note(`${title} · ${body}${details.roll?` Roll: ${details.roll}.`:''}`);
}
function monsterName(m){return m.id===0?'Large Minotaur':'Roaming Minotaur';}
function draw(type){
  if(!state.deck[type].length&&type!=='item')state.deck[type]=shuffle(decks[type]);
  return state.deck[type].pop();
}
function open(i){return !state.tiles[i].collapsed;}
function blocked(a,b){
  const d=adjacent[a].indexOf(b);
  if(d<0||!open(a)||!open(b))return true;
  return !state.links[edge(a,b)]&&!(state.tiles[a].mask&(1<<d)&&state.tiles[b].mask&(1<<((d+2)%4)));
}
function floorOpening(a,b){
  const d=adjacent[a].indexOf(b);
  return d>=0&&open(b)&&Boolean(state.links[edge(a,b)]||(state.tiles[a].mask&(1<<d)));
}
function openPassage(a,b){
  const link=edge(a,b);
  delete state.contributions[link];
  state.links[link]=true;
  state.tiles[b].seen=true;
}
function monstersAt(i){return state.monsters.filter(m=>m.pos===i);}

// ---------- Damage and loss ----------
function lose(reason,title='The Labyrinth Wins'){
  if(state.won||state.lost)return;
  state.lost={reason,turn:state.turn,round:round(),secured:secureCount(),atGate:state.players.filter(p=>inMaze(p)&&p.pos===state.gate).length};
  announce('Game over',title,reason,{image:'minotaur-token'});
}
function hit(id,amount,kind,source='Minotaur'){
  // kind: 'minotaur' | 'trap' | 'collapse'
  if(state.lost||state.won)return;
  const p=state.players[id];
  if(!inMaze(p))return;
  const roll=die();
  const base=kind==='trap'?amount+1:kind==='collapse'?3:1;
  const avoid=base+(p.role===3?1:0);
  const dodged=roll<=avoid,before=p.hp;
  if(!dodged){p.hp=Math.max(0,p.hp-amount);state.stats.hits++;}
  const fatal=!dodged&&!before&&tune().downedHitLoses;
  const outcome=dodged?`${p.name} dodged and takes no damage.`:before
    ?`${p.name} lost ${before-p.hp} health (${p.hp}/5 remaining).`
    :fatal?`${p.name} was already downed and is lost in the labyrinth.`:`${p.name} is already downed.`;
  announce(kind==='trap'?'Trap dodge roll':kind==='collapse'?'Collapse dodge roll':'Minotaur attack',dodged?'Dodged':`${source} hit!`,outcome,{
    targetName:p.name,damage:before-p.hp,dodged,roll,rule:`Dodge on ${dodgeText(avoid)}${p.role===3?' with Adventurer’s bonus':''}. Otherwise take ${amount} damage.${!before&&tune().downedHitLoses?' A downed explorer who is hit is lost.':''}`,icon:dodged?'↗':'✦',focusTile:p.pos
  });
  if(fatal){
    p.lost=true;
    if(state.engineer?.player===id)state.engineer=false;
    announce('Health','Explorer lost',`${p.name} was lost at ${at(p.pos)}. The remaining explorers can still escape.`,{icon:'☠',focusTile:p.pos});
    finishCheck();
    return;
  }
  if(before&&!p.hp){
    // Guided teammates move using the active explorer's AP, not their own.
    if(id===state.active)state.ap=0;
    state.stats.downed++;
    const apLoss=id===state.active?' Any remaining AP is lost.':'';
    announce('Health','Player downed',`${p.name} is down.${apLoss} While down, they start each turn with 1 AP. A teammate on the same tile can spend ${tune().rescueCost} AP to rescue them. One more hit and they are lost.`,{icon:'♥'});
  }
}
// On equal volume, the most recent sound wins.
function noise(pos,level){
  if((mode().noise||tune().noise)&&level>=(state.noise?.level??0))state.noise={pos,level};
}
function trap(id){
  noise(state.players[id].pos,2);
  const p=state.players[id], card=draw('trap');
  state.stats.trapsSprung++;
  if(card!=='spawn'){
    announce('Trap triggered',card===1?'Pressure Plate':'Falling Stones',`${p.name} triggered a trap at ${at(p.pos)}. Roll to dodge ${card} damage.`,{image:'trap',focusTile:p.pos,explorer:id});
    hit(id,card,'trap','Trap');
    return;
  }
  if(state.monsters.length>=mode().cap){
    announce('Trap triggered','Roaming Minotaur',`${p.name} triggered a trap at ${at(p.pos)}, but the maze is already at its Minotaur limit. No Minotaur appears.`,{image:'minotaur-token',focusTile:p.pos,explorer:id});
    return;
  }
  // Roll a column and row, rerolling until the tile is clear of players and still standing.
  let spawn,tries=0;
  do{spawn=(die5().at(-1)-1)+5*(die5().at(-1)-1);tries++;}while(tries<50&&(!open(spawn)||state.players.some(q=>inMaze(q)&&q.pos===spawn)));
  const m={id:state.nextMonster++,pos:spawn};
  state.monsters.push(m);
  announce('Trap triggered','Roaming Minotaur',`${p.name} triggered a trap at ${at(p.pos)}. A roaming Minotaur appeared at ${at(spawn)}.`,{image:'minotaur-token',focusTile:p.pos,explorer:id,spawn:{...m}});
  monsterArrives(m,spawn,false);
}
// Shared by walking, hunting, being pushed and spawning, so the rules are the same however a Minotaur arrives.
function monsterArrives(m,b,attack=true){
  const t=state.tiles[b];
  if(t.tokens.length===1){
    const [owner]=t.tokens;t.tokens=[];
    announce('Pedestal','Token Knocked Loose',`${monsterName(m)} knocked the loose token off ${at(b)}. It returned to ${state.players[owner].name}.`,{image:'pedestal'});
  }
  if(attack)state.players.forEach((p,id)=>{if(p.pos===b)hit(id,1,'minotaur',monsterName(m));});
}
function enter(id,i){
  const p=state.players[id],t=state.tiles[i];
  p.pos=i;t.seen=true;
  note(`${p.name} moved to ${at(i)}.`);
  const waiting=monstersAt(i);
  if(t.trap){
    if(!t.trapKnown){t.trapKnown=true;}
    trap(id);
  }
  for(const m of waiting)if(!m.stunned)hit(id,1,'minotaur',monsterName(m));
  if(p.role===6&&inMaze(p)&&!state.lost&&t.mask!==15&&t.mask!==0){
    state.pendingTurn={tile:i,player:id};
    // No direction choice is needed if neither direction can turn.
    if(shored(i))cursedTurn(1);
  }
}
function cursedTurn(dir){
  const {tile,player:id}=state.pendingTurn;
  const before=boardScene();
  state.pendingTurn=null;
  if(!turnTile(tile,dir)){
    announce('Character effect','Shore Up stopped the curse',`The braces held at ${at(tile)}.`,{before,focusTile:tile,blockedTurn:{tile,degrees:dir*90}});
    return;
  }
  announce('Character effect','The Curse Turns the Maze',`${state.players[id].name} turned ${at(tile)} 90° ${dir>0?'clockwise':'counterclockwise'} on entry.`,{icon:dir>0?'↷':'↶',before,focusTile:tile,spin:{tile,degrees:dir>0?90:-90}});
}
function tideRow(){return 4-((round()-1)%5);}
E.tideRow=tideRow;
// The board and the rules use the same coordinates, including after a reload.
function fieldAt(i){
  const x=i%5,y=Math.floor(i/5);
  switch(tune().field){
    case 'spring':return x+y===4;
    case 'sun':case 'beam':return x===(round()-1)%5;
    case 'ice':return y===tideRow();
    case 'briar':return x===y||x+y===4;
    case 'moon':return state.players.some(p=>inMaze(p)&&p.pos===i);
    case 'eclipse':return x===2||y===2;
    default:return false;
  }
}
E.fieldAt=fieldAt;
function fieldAP(p){
  const on=fieldAt(p.pos),field=tune().field;
  if(!p.hp)return;
  const paired=field==='moon'&&state.players.some(q=>q!==p&&inMaze(q)&&p.pos===q.pos);
  if((field==='sun'&&on)||paired){
    state.ap++;
    note(`${paired?'Moon bond':'Sunbeam'} · ${p.name} gains 1 AP.`);
  }
  if(state.ap>1&&((field==='briar'&&on)||(field==='eclipse'&&round()%2===0&&!on))){
    state.ap--;
    note(`${field==='briar'?'Thorns':'Eclipse'} · ${p.name} loses 1 AP.`);
  }
}
E.chargeTargets=chargeTargets;
function beginTurn(){
  const p=player();
  if(!p.started&&state.tiles[p.pos].trap)enter(state.active,p.pos);
  if(!inMaze(p)){state.ap=0;return;}
  p.started=true;
  // Heal before calculating AP so a spring can revive a downed explorer.
  if(tune().field==='spring'&&fieldAt(p.pos)&&p.hp<5){
    p.hp++;
    note(`Spring at ${at(p.pos)} · ${p.name} regains 1 HP.`);
  }
  const normalAP=p.hp?4+Number(p.role===7||(p.role===11&&round()%2===1))-p.debt:1;
  state.ap=Math.max(1,normalAP-(p.curseAP||0));
  if(p.curseAP){
    announce('Cursed item','The Idol Takes Its Toll',`${p.name} starts with ${state.ap} AP${state.ap<normalAP?' after losing 1 AP to the Clinging Idol':'. The 1 AP minimum protects this turn'}.`,{icon:itemIcon[curse]});
    p.curseAP=0;
  }
  if(tune().field)fieldAP(p);
  if(tune().tide&&Math.floor(p.pos/5)===tideRow()&&state.ap>1){
    state.ap--;
    note(`Rising tide · ${p.name} starts in water at ${at(p.pos)} and loses 1 AP.`);
  }
  p.debt=0;state.rescued=[];if(state.engineer&&state.engineer.player===state.active)state.engineer=false;state.sensed=false;state.couriered=false;state.repelled=false;state.hacked=false;state.disarmed=false;state.control=null;
  note(`${p.name} began their turn with ${state.ap} AP.`);
}
function search(p,guided){
  noise(p.pos,1);
  if(tune().echo){
    for(const i of adjacent[p.pos])if(i>=0&&open(i))state.tiles[i].seen=true;
    note(`Echo · corridors around ${at(p.pos)} revealed.`);
  }
  const roll=die();
  state.stats.searches++;
  const t=state.tiles[p.pos];
  if(tune().searchOncePerTile)t.searched=true;
  const bonus=!guided&&p.role===5;
  const succeeds=bonus?roll>=3:roll%2===0;
  const rule=(bonus?'Treasure Hunter finds an item on 3–6.':'Find an item on an even roll (2, 4, or 6).')+(tune().searchOncePerTile?' Each corridor can be searched once.':'');
  if(!succeeds||!state.deck.item.length){
    announce('Search result','Nothing Found',succeeds?'The search succeeded, but the item deck is empty.':'The search missed.',{roll,rule,icon:'◇'});
    return;
  }
  const item=draw('item');
  if(item===curse){
    p.curseAP=1;
    announce('Cursed item card',curse,`The idol clings to ${p.name}. Lose 1 AP at the start of your next turn, to a minimum of 1 AP. Then discard the curse.`,{roll,rule,icon:itemIcon[item]});
    return;
  }
  state.stats.items++;
  p.items.push(item);
  announce('Item card',item,`${items[item]} Added to ${p.name}’s inventory. Costs 0 AP to use.`,{roll,rule,icon:itemIcon[item]});
}
function secureCount(){return state.tiles.filter(t=>t.tokens.length===2).length;}
function available(id){return 2-state.tiles.reduce((n,t)=>n+t.tokens.filter(owner=>owner===id).length,0);}
function pedestalsLeft(){return state.tiles.filter(t=>t.kind==='pedestal'&&(t.tokens.length===2||!t.collapsed)).length;}
// Push Minotaurs off a tile to the safest open neighbour: no players, no Minotaur, ideally not a pedestal.
function disperse(i,targets=monstersAt(i)){
  const neighbors=adjacent[i].filter(j=>j>=0&&open(j));
  const score=j=>(state.players.some(p=>inMaze(p)&&p.pos===j)?100:0)+(monstersAt(j).length?10:0)+(state.tiles[j].kind==='pedestal'?1:0);
  const safe=[...neighbors].sort((x,y)=>score(x)-score(y))[0];
  if(safe===undefined)return false;
  targets.forEach(m=>{m.pos=safe;monsterArrives(m,safe);});
  return true;
}
function repel(m,hunter=false){
  const from=m.pos;
  const trapped=m.id===0&&!adjacent[from].some(j=>j>=0&&open(j));
  // The Minotaur Hunter's repel always works and stuns the large Minotaur: it
  // sits out its next hunt and can't hurt anyone who walks into it until then.
  const stun=hunter&&m.id===0;
  if(stun)m.stunned=true;
  if(trapped){
    announce(hunter?'Hunter’s repellent':'Repellent',stun?'Minotaur Stunned':'Repel failed',
      `The large Minotaur has nowhere to move${stun?', but it is stunned and harmless until after its next hunt':''}.`,
      {focusTile:from,icon:'♨',repelFailed:!stun});
    return;
  }
  const before=boardScene();
  if(m.id===0)disperse(m.pos,[m]);
  else state.monsters=state.monsters.filter(other=>other.id!==m.id);
  announce(hunter?'Hunter’s repellent':'Repellent','Minotaur Driven Off',m.id===0?`The large Minotaur was driven from ${at(from)} to ${at(m.pos)}.${stun?' It is stunned and harmless until after its next hunt.':''}`:'A roaming Minotaur fled the maze.',
    {image:'minotaur-token',before,focusTile:m.id===0?m.pos:from});
}
function place(i,ids){
  noise(i,2);
  const tile=state.tiles[i];
  tile.tokens.push(...ids);
  note(`${ids.map(id=>state.players[id].name).join(' and ')} placed ${ids.length===2?'tokens':'a token'} at ${at(i)}.`);
  if(tile.tokens.length===2){
    state.stats.pedestals++;
    if(tune().bloom&&!tile.bloomed){
      tile.bloomed=true;
      for(const p of state.players)if(inMaze(p)&&p.hp<5){
        if(!p.hp)state.stats.revived++;
        p.hp++;
      }
      note('Bloom · the first seal at '+at(i)+' restored 1 HP to each injured explorer.');
    }
    if(tune().forge){
      for(const j of adjacent[i])if(j>=0&&open(j))openPassage(i,j);
      note(`Forge · passages around ${at(i)} opened permanently.`);
    }
    const owners=[...new Set(tile.tokens)].map(id=>state.players[id].name).join(' and ');
    announce('Pedestal','Pedestal Secured',`${owners} secured ${at(i)}. This counts as one secured pedestal. ${secureCount()} of ${state.players.length} secured.`,{image:'pedestal'});
    if(secureCount()===state.players.length&&!state.openTurn){
      state.openTurn=state.turn;
      announce('Escape objective','The Gate Is Open',`Reach ${at(state.gate)} and spend 1 AP per explorer to leave.${tune().enrage?tune().packEnrage?' All Minotaurs now move twice per hunt.':' The large Minotaur now moves twice per hunt.':''} The gate stays open.`,{image:'gate'});
    }
  }
}
// Repeated partnerships are legal. Only the final pedestal may use two
// tokens from one owner, when every other explorer's tokens are locked.
function feasible(i,ids){
  const fixed=state.tiles[i].tokens.concat(ids);
  if(fixed.length>2||ids.some(id=>available(id)<ids.filter(k=>k===id).length))return false;
  if(fixed.length<2||fixed[0]!==fixed[1])return true;
  return secureCount()===state.players.length-1&&
    !state.tiles.some(t=>t.tokens.length===2&&t.tokens.includes(fixed[0]));
}
function recall(id,i){
  const tokens=state.tiles[i].tokens;
  const index=tokens.indexOf(id);
  if(index<0)return;
  tokens.splice(index,1);
  note(`${state.players[id].name} recalled a token from ${at(i)}.`);
}
function escapeCount(){return state.players.filter(p=>p.escaped).length;}
function stars(){
  const count=escapeCount(),total=state.players.length;
  if(!count)return 0;
  if(count===total)return 3;
  return count>1&&count===total-1?2:1;
}
function finishCheck(deadline=false){
  if(state.won||state.lost||(!deadline&&state.players.some(inMaze)))return;
  const count=escapeCount(),total=state.players.length;
  if(!count){
    lose(deadline?`The labyrinth fell at the end of round ${round()}. Nobody made it out.`:'The labyrinth claimed every explorer.',deadline?'The Labyrinth Falls':undefined);
    return;
  }
  state.won=true;
  state.escapedCount=count;
  state.stars=stars();
  state.clean=state.stars===3;
  announce('Game complete',state.clean?'Everyone Escaped!':'Survivors Escaped!',`${count} of ${total} explorers escaped in round ${round()} of ${mode().rounds} for ${state.stars} of 3 stars.`,{image:'gate'});
}

// ---------- End of turn ----------
// The Engineer's braces protect a 3x3 block centred on the tile they shored up.
function shored(tile){
  if(state.engineer===false||state.engineer==null)return false;
  const c=state.engineer.tile;
  if(Math.abs(c%5-tile%5)>1||Math.abs(Math.floor(c/5)-Math.floor(tile/5))>1)return false;
  return state.players[state.engineer.player];
}
E.shored=shored;
// Guard the physical rotation, including full turns and symmetric corridors.
function turnTile(i,quarters){
  const tile=state.tiles[i];
  if(tile.collapsed||shored(i))return false;
  tile.mask=spin(tile.mask,(quarters+4)%4);
  tile.turns=((tile.turns??0)+quarters+4)%4;
  return true;
}
function rotateColumn(){
  const roll=die(),total=tune().rotationCount==='half'?Math.ceil(roll/2):roll;
  const column=state.column, letter=String.fromCharCode(65+column);
  const nextColumn=String.fromCharCode(65+(column+1)%5);
  announce('Rotation count roll',`One column: ${letter}`,`Rotate ${total} ${total===1?'time':'times'} in column ${letter}. Each attempt rolls for a row and then rolls for how far that tile turns.`,{
    icon:'⟳',roll,rollLabel:'Count',column,
    rule:tune().rotationCount==='half'?`Halve the count die, rounding up: 1–2 → 1, 3–4 → 2, 5–6 → 3. Next turn the marker moves from ${letter} to ${nextColumn}.`:`The count die gives 1–6 attempts. Next turn the marker moves from ${letter} to ${nextColumn}.`
  });
  for(let i=0;i<total;i++){
    const before=boardScene();
    const rowRolls=die5(),row=rowRolls.at(-1);
    const tile=column+5*(row-1),r=die(),degrees=r*90;
    const t=state.tiles[tile];
    const turned=turnTile(tile,r);
    const eng=!turned&&!t.collapsed&&shored(tile);
    if(turned)state.stats.rotation++;
    const result=t.collapsed?`${at(tile)} has collapsed. Nothing turns.`:eng?`${eng.name}’s braces held. ${at(tile)} does not turn.`
      :`The tile turns ${r} ${r===1?'quarter-turn':'quarter-turns'} clockwise (${degrees}°).${before&&before.masks[tile]===t.mask?' Its exits finish in the same positions.':''}`;
    announce(`Rotation ${i+1} of ${total}`,eng?`Shore Up held at ${at(tile)}`:`Rotate ${at(tile)}`,result,{
      before,column,focusTile:tile,spin:turned?{tile,degrees}:null,blockedTurn:eng?{tile,degrees}:null,
      dice:[...rowRolls.map((value,j)=>({value,label:j===rowRolls.length-1?'Row':'Row · reroll'})),{value:r,label:'Rotation'}],
      rule:`The row die picked ${row} (reroll 6). The maze attempted ${degrees}° at ${at(tile)}.`
    });
  }
}
function chargeTargets(monster){
  if(!mode().charge||!state.tiles[monster.pos].seen)return [];
  let nearest=Infinity;
  const targets=[];
  for(let direction=0;direction<4;direction++){
    const path=[];
    let from=monster.pos;
    for(let to=adjacent[from][direction];to>=0;to=adjacent[from][direction]){
      if(!open(to)||!state.tiles[to].seen||blocked(from,to))break;
      path.push(to);
      from=to;
      const occupants=state.players.filter(explorer=>inMaze(explorer)&&explorer.pos===to);
      if(!occupants.length)continue;
      const standing=occupants.filter(explorer=>explorer.hp>0);
      if(standing.length&&path.length<=nearest){
        if(path.length<nearest){
          nearest=path.length;
          targets.length=0;
        }
        for(const explorer of standing)targets.push({explorer,distance:path.length,path});
      }
      break;
    }
  }
  return targets;
}
function pursuitTargets(monster){
  if(!tune().hunt||!mode().pursuit)return [];
  const charges=chargeTargets(monster);
  if(charges.length)return charges;
  let nearest=mode().huntRange;
  const tied=[];
  for(const explorer of state.players){
    const distance=dist(monster.pos,explorer.pos);
    if(!inMaze(explorer)||explorer.hp<=0||distance===0||distance>nearest)continue;
    if(distance<nearest){
      nearest=distance;
      tied.length=0;
    }
    tied.push({explorer,distance});
  }
  return tied;
}
function huntStep(from,target){
  const dx=target%5-from%5,dy=Math.floor(target/5)-Math.floor(from/5);
  const horiz=dx?from+Math.sign(dx):-1,vert=dy?from+5*Math.sign(dy):-1;
  const choices=Math.abs(dx)>=Math.abs(dy)?[horiz,vert]:[vert,horiz];
  return choices.find(tile=>tile>=0&&open(tile))??-1;
}
function pursuitPath(from,target,pace){
  const path=[];
  while(path.length<pace&&from!==target){
    const next=huntStep(from,target);
    if(next<0)break;
    path.push(next);
    if(state.players.some(explorer=>inMaze(explorer)&&explorer.pos===next))break;
    from=next;
  }
  return path;
}
function minotaurRule(){
  const sound=(mode().noise||tune().noise)?'Without a target, investigate the loudest sound this round. Forced crossings, traps and token placements outrank searches and reveals. Latest wins ties. ':'';
  if(state.mode==='Expert'){
    const m=mode();
    return `Charge along a clear, revealed corridor. Otherwise track within ${m.huntRange} steps. Pace by die face (1–6): ${m.pursuit.join(', ')} tiles. ${sound}Otherwise: ${moveKey}.`;
  }
  if(state.mode==='Standard')return `Track one step without rolling at exactly 3 tiles. Within 2 tiles roll for pace: 1–3 → 1, 4–5 → 2, 6 → 3 tiles. ${sound}Otherwise: ${moveKey}.`;
  return '1 West · 2 North · 3 East · 4 South · 5–6 Hunt the explorer whose turn ended if they are standing one tile away, otherwise stay.';
}
function moveMonster(m,step){
  const before=boardScene(),from=m.pos,name=monsterName(m);
  const targets=pursuitTargets(m);
  const target=targets.length>1?targets[random(targets.length)]:targets[0];
  let roll,path,body,modeLabel,icon='◎';
  if(target?.path){
    path=target.path;
    modeLabel='Charge · no roll';
    icon='↯';
    body=`${name} saw ${target.explorer.name} and charged ${path.length} ${path.length===1?'tile':'tiles'} from ${at(from)} to ${at(path.at(-1))}.`;
  }else if(target){
    const tracking=state.mode==='Standard'&&target.distance===3;
    if(!tracking)roll=die();
    const pace=tracking?1:mode().pursuit[roll-1];
    path=pursuitPath(from,target.explorer.pos,pace);
    modeLabel=tracking?'Tracking · no roll':'Pursuit speed';
    const moved=path.length;
    const progress=moved?`moved ${moved} ${moved===1?'tile':'tiles'} to ${at(path.at(-1))}`:`could not get closer and stayed at ${at(from)}`;
    body=`${name} spotted ${target.explorer.name} ${target.distance} ${target.distance===1?'tile':'tiles'} away and ${progress}.`;
  }else if((mode().noise||tune().noise)&&state.noise){
    roll=die();
    path=pursuitPath(from,state.noise.pos,mode().pursuit[roll-1]);
    body=`${name} followed noise at ${at(state.noise.pos)} from ${at(from)} to ${at(path.at(-1)??from)}.`;modeLabel='Noise';
  }else{
    roll=die();
    const move=movement[roll-1];
    icon=move.edge>=0?move.arrow:'•';
    modeLabel='Movement roll';
    const explorer=player();
    const introHunt=move.edge<0&&!mode().pursuit&&tune().hunt&&inMaze(explorer)&&explorer.hp>0&&dist(from,explorer.pos)===1;
    if(introHunt)modeLabel='Tracking';
    const to=introHunt?huntStep(from,explorer.pos):move.edge>=0?adjacent[from][move.edge]:-1;
    path=to>=0&&open(to)?[to]:[];
    body=path.length?`${name} ${introHunt?'tracked '+explorer.name:'moved '+move.direction.toLowerCase()} from ${at(from)} to ${at(to)}.`
      :`${name} stayed at ${at(from)}.`;
  }
  if(targets.length>1)body+=` The target was drawn at random from ${targets.length} equally close explorers.`;
  const b=path.at(-1)??from;
  m.pos=b;
  announce(modeLabel,name+(step?` · move ${step}`:''),body,{roll,rollLabel:target&&roll?'Pace':undefined,icon,
    rule:minotaurRule(),before,focusTile:b,monsterPath:{id:m.id,tiles:path}});
  path.forEach((tile,i)=>monsterArrives(m,tile,i===path.length-1));
}
// Roll the Ember Vault target once at the start of a round and persist it.
function forecastTremor(){
  if(!tune().forecast||round()<mode().collapseFrom||state.forecast)return;
  const candidates=cells.filter(i=>open(i)&&i!==state.gate&&!adjacent[state.gate].includes(i)&&state.tiles[i].tokens.length<2);
  if(candidates.length)state.forecast={tile:candidates[random(candidates.length)]};
}
function collapseRound(){
  const m=mode();
  const n=(m.lateCollapse||tune().lateCollapse)&&round()>=5?2:state.openTurn&&m.collapsesOpen?m.collapsesOpen:m.collapses;
  for(let k=0;k<n&&!state.lost&&!state.won;k++){
    const before=boardScene();
    const warned=tune().forecast&&state.forecast;
    const colRolls=warned?[warned.tile%5+1]:die5(),rowRolls=warned?[Math.floor(warned.tile/5)+1]:die5();
    if(warned)delete state.forecast;
    const tile=(colRolls.at(-1)-1)+5*(rowRolls.at(-1)-1),t=state.tiles[tile];
    const dice=[...colRolls.map((value,j)=>({value,label:j===colRolls.length-1?'Column':'Column · reroll'})),...rowRolls.map((value,j)=>({value,label:j===rowRolls.length-1?'Row':'Row · reroll'}))];
    const rule=warned?'The marked tile takes the tremor. A secured pedestal, occupant or Engineer can keep it standing.':'Tremor: roll the column and row (reroll 6). The gate, its neighbours, secured pedestals and occupied tiles hold. Anyone on a tile that holds rolls to dodge falling rubble.';
    const occupied=state.players.map((p,id)=>inMaze(p)&&p.pos===tile?id:-1).filter(id=>id>=0);
    let body;
    if(t.collapsed)body=`${at(tile)} is already rubble. The tremor passes.`;
    else if(tile===state.gate||adjacent[state.gate].includes(tile))body=`${at(tile)} shakes, but the stonework around the gate holds.`;
    else if(t.tokens.length===2)body=`${at(tile)} shakes, but the secured pedestal holds the ceiling up.`;
    else if(occupied.length||monstersAt(tile).length)body=`${at(tile)} shakes but holds while someone stands on it.`;
    else{
      const eng=shored(tile);
      if(eng)body=`${eng.name}’s braces held ${at(tile)} up.`;
      else{
        const loose=t.tokens[0];
        t.collapsed=true;t.seen=true;t.tokens=[];
        for(const key of Object.keys(state.links))if(key.split('-').map(Number).includes(tile))delete state.links[key];
        for(const key of Object.keys(state.contributions))if(key.split('-').map(Number).includes(tile))delete state.contributions[key];
        state.stats.collapsed++;
        body=`${at(tile)} collapsed into rubble${t.kind==='pedestal'?' and took its pedestal with it':''}${loose!==undefined?`. ${state.players[loose].name}’s token was returned`:''}. Nobody can enter it now.`;
      }
    }
    announce('Collapse',`Tremor at ${at(tile)}`,body,{icon:'☗',before,focusTile:tile,dice,rule});
    if(occupied.length&&!t.collapsed&&!(tile===state.gate||adjacent[state.gate].includes(tile)||t.tokens.length===2))occupied.forEach(id=>hit(id,1,'collapse','Falling rubble'));
  }
  if(!state.openTurn&&!state.lost&&!state.won&&pedestalsLeft()<state.players.length)lose(`Too many pedestals have collapsed. The gate can never open.`,'The Way Is Sealed');
}
function minotaurPhaseDue(){return !mode().roundHunt||!state.players.slice(state.active+1).some(inMaze);}
function endTurn(){
  if(state.hold||state.won||state.lost||state.events.length||state.introStep!=null||state.pendingTurn)return false;
  const endOfRound=!state.players.slice(state.active+1).some(inMaze);
  rotateColumn();
  for(const m of minotaurPhaseDue()?[...state.monsters]:[]){
    if(m.stunned){
      delete m.stunned;
      announce('Minotaur hunt','Minotaur Stunned',`${monsterName(m)} is still reeling at ${at(m.pos)} and skips this hunt.`,{focusTile:m.pos,icon:'✦'});
      continue;
    }
    const moves=(m.id===0||tune().packEnrage)&&state.openTurn&&tune().enrage?2:1;
    for(let s=1;s<=moves&&!state.lost&&!state.won&&state.monsters.includes(m);s++)moveMonster(m,moves>1?s:0);
    if(state.lost||state.won)break;
  }
  if((mode().noise||tune().noise)&&endOfRound)state.noise=null;
  const r=round();
  if(endOfRound&&!state.lost&&!state.won){
    const m=mode();
    if(tune().collapse&&r>=m.collapseFrom)collapseRound();
    if(!state.lost&&!state.won&&tune().roundLimit&&r>=m.rounds)finishCheck(true);
    else if(!state.lost&&!state.won&&tune().roundLimit&&r===m.rounds-1)announce('Warning','Final Round',`The labyrinth falls at the end of the next round. Reach the gate and spend 1 AP to leave.`,{icon:'⌛'});
  }
  state.column=(state.column+1)%5;
  state.control=null;state.pendingTurn=null;
  if(state.lost||state.won)return true;
  do{
    state.active=(state.active+1)%state.players.length;
    state.turn++;
  }while(!inMaze(player()));
  if(endOfRound)forecastTremor();
  state.hold=true;
  return true;
}

// Use exactly the same visibility check for targeting and drawing. A hidden
// trap cannot be discovered by probing the action list or opening the pack.
function trapVisible(i){
  const t=state.tiles[i];
  return !t.collapsed&&t.trap&&((t.seen&&t.trapKnown)||!trapsHidden()||(tune().field==='beam'&&fieldAt(i)));
}
E.trapVisible=trapVisible;
function disarm(i,p){
  const tile=state.tiles[i];
  tile.trap=false;
  tile.trapKnown=false;
  announce('Trap disabled',`Trap disabled · ${at(i)}`,`${p.name} permanently cleared this tile.`,{focusTile:i});
}

// ---------- Actions ----------
// options(selected) lists what the active player can do on a tile. Each action carries a type for the bots.
function options(b){
  const actions=[];
  if(state.won||state.lost||state.hold||!inMaze(player()))return actions;
  const guided=state.control!=null,id=state.control??state.active,p=actor(),tile=state.tiles[b];
  if(!p||!inMaze(p))return actions;
  const a=p.pos,role=guided?null:p.role;
  const add=(label,cost,run,project,meta={})=>{
    const banked=project?Math.min(cost,p.projects[project]||0):0;
    const due=cost-banked;
    actions.push({label,cost:due,banked,project,price:project&&due>state.ap&&state.ap?`Bank ${state.ap} of ${due} AP`:`${due} AP${banked?` (${banked} banked)`:''}`,disabled:project?due>0&&state.ap===0:due>state.ap,...meta,tile:b,run:()=>{
      if(guided)state.control=null;
      if(project){
        const pay=Math.min(state.ap,due);state.ap-=pay;
        if(pay<due){p.projects[project]=banked+pay;note(`${p.name} banked ${pay} AP toward ${label.toLowerCase()}.`);return;}
        delete p.projects[project];
      }else state.ap-=due;
      run();
    }});
  };
  const simple=(label,run,meta={})=>actions.push({label,price:'',cost:0,...meta,tile:b,run});
  if(state.pendingTurn){
    if(b===state.pendingTurn.tile){
      simple('Curse · turn left ↶',()=>cursedTurn(-1),{type:'curse',dir:-1});
      simple('Curse · turn right ↷',()=>cursedTurn(1),{type:'curse',dir:1});
    }
    return actions;
  }
  if(tile.collapsed)return actions;
  const near=adjacent[a].includes(b);
  const crew=state.players.map((q,j)=>({q,j})).filter(({q,j})=>inMaze(q)&&q.pos===b&&id!==j);
  if(near){
    if(tile.seen&&!blocked(a,b))add('Move here',1,()=>enter(id,b),null,{type:'move'});
    if(!tile.seen&&floorOpening(a,b))add('Reveal tile',1,()=>{noise(b,1);tile.seen=true;note(`${p.name} revealed ${at(b)}.`);},null,{type:'reveal'});
    const obstructed=tile.seen?blocked(a,b):!floorOpening(a,b);
    if(obstructed)add('Force a crossing',tune().field==='ice'&&fieldAt(a)?2:breachCost,()=>{state.stats.breaches++;noise(b,2);if(tune().permanentForce)openPassage(a,b);enter(id,b);},`cross-${a}-${b}`,{type:'force'});
    // A brace starts only against a wall. Once started it can be finished from
    // either end, even if a rotation has since lined the exits up.
    const link=edge(a,b),prior=state.contributions[link];
    const together=state.players.some((q,j)=>j!==id&&inMaze(q)&&q.pos===a);
    if(!state.links[link]&&prior!==id&&(prior!==undefined||(obstructed&&(crew.length||together)))){
      add(prior===undefined?'Start bracing passage':'Finish bracing passage',1,()=>{
        if(prior===undefined){
          state.contributions[link]=id;
          announce('Teamwork','Brace started · 1 of 2',`${p.name} braced ${at(a)}–${at(b)}. A teammate can finish from either side for 1 AP.`);
        }else{
          openPassage(a,b);
          state.stats.braced++;
          announce('Teamwork','Passage Braced',`Passage ${at(a)}–${at(b)} is permanently open, even after the maze rotates.`,{icon:'◆'});
        }
      },null,{type:'brace'});
    }
    if(role===6&&p.hp&&!tile.seen&&!state.sensed)add('Second sight · reveal through the wall',0,()=>{tile.seen=true;state.sensed=true;note(`${p.name} sensed ${at(b)}.`);},null,{type:'sense'});
  }
  if(a===b){
    if(a===state.gate&&state.openTurn)add('Leave the labyrinth',1,()=>{
      p.escaped=true;
      if(state.engineer?.player===id)state.engineer=false;
      announce('Escape','Explorer escaped',`${p.name} left through the gate. ${escapeCount()} of ${state.players.length} explorers are out.`,{image:'gate',focusTile:a});
      finishCheck();
    },null,{type:'escape'});
    if(tile.kind==='pedestal'&&tile.tokens.length<2){
      const surcharge=monstersAt(b).length?1:0;
      if(!surcharge&&available(id)>0&&feasible(b,[id]))add('Place token',1,()=>place(b,[id]),null,{type:'place'});
      for(const {q,j} of crew){
        if(tile.tokens.length&&!surcharge)continue;
        const ids=[id,j].filter(k=>!tile.tokens.includes(k));
        if(ids.length+tile.tokens.length!==2||tile.tokens.some(k=>k!==id&&k!==j)||!ids.every(k=>available(k)>0)||!feasible(b,ids))continue;
        add(`Secure with ${q.name}${surcharge?' · clear Minotaur':''}`,ids.length+surcharge,()=>{
          if(surcharge){const before=boardScene();disperse(b);announce('Teamwork','Minotaur Driven Off',`The pair cleared ${at(b)} before securing the pedestal.`,{image:'minotaur-token',before,focusTile:b});}
          if(!state.lost)place(b,ids);
        },`joint-${b}-${j}-${ids.join('-')}`,{type:'secure',partner:j});
      }
    }
    for(const {q,j} of crew)if(!q.hp&&!state.rescued.includes(j))add(`Rescue ${q.name}`,tune().rescueCost,()=>{q.hp=tune().rescueHp;state.rescued.push(j);state.stats.revived++;announce('Teamwork','Player Rescued',`${p.name} restored ${q.name} to ${tune().rescueHp} health.`,{icon:'♥'});},null,{type:'rescue',target:j});
    if(p.hp&&tile.kind==='floor'&&!(tune().searchOncePerTile&&tile.searched))add('Search for an item',1,()=>search(p,guided),null,{type:'search'});
  }
  if(tile.tokens.includes(id))add(tile.tokens.length===2?'Recall · unsecure':'Recall token',1,()=>recall(id,b),null,{type:'recall'});
  if(!p.hp)return actions;
  const rotate=(name,consume,type,cost=1)=>{
    if(!tile.seen||!(a===b||near)||shored(b))return;
    for(const k of [1,2,3])add(`${name} · rotate ${k*90}°`,cost,()=>{const before=boardScene();if(!turnTile(b,k))return;consume?.();announce('Tile rotation',`Rotate ${at(b)}`,`${p.name} rotated this tile ${k*90}° clockwise.`,{before,focusTile:b,spin:{tile:b,degrees:k*90}});},null,{type,turns:k});
  };
  if(role===2&&!state.hacked)rotate('Hack',()=>{state.hacked=true;},'hack');
  if(role===1&&(a===b||near||straight(a,b))){
    for(const {q,j} of [...crew,...(a===b?[{q:p,j:id}]:[])])if(q.hp<5)add(`Heal ${q.name}`,1,()=>{
      const was=q.hp;q.hp=Math.min(5,q.hp+(a===b||near?2:1));
      if(!was){state.stats.revived++;announce('Teamwork','Player Revived',`${p.name} revived ${q.name} to ${q.hp} health.`,{icon:'♥'});}
      else note(`${p.name} healed ${q.name}.`);
    },null,{type:'heal',target:j});
  }
  if(role===0&&(a===b||near))for(const {j,q} of crew)simple(`Guide ${q.name} · choose an action`,()=>{state.control=j;},{type:'guide',target:j});
  if(role===4&&a===b&&!state.engineer)add('Shore up · protect this area',0,()=>{state.engineer={player:id,tile:b};note(`${p.name} shored up the tiles around ${at(b)}.`);},null,{type:'shore'});
  if(role===8&&!state.repelled&&(near||a===b))for(const m of monstersAt(b))add(`Hunter’s repellent · ${m.id?'roaming':'large'}`,2,()=>{state.repelled=true;repel(m,true);},null,{type:'hunter',monster:m.id});
  const marked=(near||a===b)&&trapVisible(b);
  if(role===12&&marked&&!state.disarmed)add('Disarm trap',2,()=>{
    state.disarmed=true;
    disarm(b,p);
  },null,{type:'disarm'});
  // Courier hand-off: once per turn, send or take a found item with a teammate up
  // to 2 tiles away, walls or not. Starting kits and the Clinging Idol stay put.
  if(role===11&&!state.couriered&&dist(a,b)<=2){
    const found=q=>new Set(q.items.slice(q.starterCount).filter(item=>item!==curse));
    const hand=(from,to,item)=>()=>{
      from.items.splice(from.items.lastIndexOf(item),1);to.items.push(item);state.couriered=true;
      announce('Courier','Item delivered',`${from.name} passed ${item} to ${to.name}. ${items[item]}`,{icon:itemIcon[item]});
    };
    for(const {q,j} of crew){
      for(const item of found(p))add(`Send ${item} to ${q.name}`,1,hand(p,q,item),null,{type:'courier',target:j,item,give:true});
      for(const item of found(q))add(`Take ${item} from ${q.name}`,1,hand(q,p,item),null,{type:'courier',target:j,item,give:false});
    }
  }
  for(const item of new Set(p.items)){
    const cost=itemCost(p,item);
    const consume=()=>{
      p.items.splice(p.items.lastIndexOf(item),1);
      if(cost)p.starterCount--;
      announce('Item used',item,`${p.name} used ${item} for ${cost} AP. ${items[item]}`,{icon:itemIcon[item]});
    };
    if(item==='Trap Disabler'&&marked)add('Use Trap Disabler',cost,()=>{
      consume();disarm(b,p);
    },null,{type:'disable-item'});
    if(item==='Pick'&&near&&tile.seen&&blocked(a,b))add('Use Pick · open passage',cost,()=>{openPassage(a,b);consume();enter(id,b);},null,{type:'pick'});
    if(item==='Torch'&&!tile.seen)add('Use Torch',cost,()=>{
      tile.seen=true;consume();
    },null,{type:'torch'});
    if(item==='Rotate Tile')rotate('Use Rotate Tile',consume,'rotate-item',cost);
    if(item==='Medpac'&&a===b)add('Use Medpac',cost,()=>{consume();state.players.filter(q=>inMaze(q)&&q.pos===a).forEach(q=>{if(!q.hp)state.stats.revived++;q.hp=Math.min(5,q.hp+2);});},null,{type:'medpac'});
    if(item==='Repellent'&&(near||a===b))for(const m of monstersAt(b))add(`Use Repellent · ${m.id?'roaming':'large'}`,cost,()=>{consume();repel(m);},null,{type:'repellent',monster:m.id});
  }
  return actions;
}
function straight(a,b){
  return adjacent[a].some((_,i)=>{
    let next=a;
    while(adjacent[next][i]>=0){const ahead=adjacent[next][i];if(!state.tiles[ahead].seen||blocked(next,ahead))break;if(ahead===b)return true;next=ahead;}
    return false;
  });
}
function tileType(i,scene){
  const t=state.tiles[i];
  const collapsed=scene?scene.collapsed?.[i]:t.collapsed, seen=scene?scene.seen[i]:t.seen, known=scene?scene.trapKnown?.[i]:t.trapKnown;
  if(collapsed)return 'collapsed';
  if(!seen)return 'hidden';
  if(t.kind==='floor'&&t.trap&&(known||!trapsHidden()||(tune().field==='beam'&&fieldAt(i))))return 'trap';
  return t.kind;
}

Object.assign(E,{start,player,round,note,boardScene,announce,monsterName,blocked,floorOpening,monstersAt,open,enter,beginTurn,endTurn,options,
  secureCount,available,feasible,inMaze,escapeCount,finishCheck,pedestalsLeft,tileType,straight,pursuitTargets,minotaurRule,minotaurPhaseDue,stars,mode:()=>mode()});

if(typeof module!=='undefined'&&module.exports)module.exports=E;else root.LabyrinthEngine=E;
})(typeof globalThis!=='undefined'?globalThis:this);
