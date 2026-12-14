// Run each variant against identical starting boards, roles and decks.
const {playGame,mulberry32,E}=require('./run');
const variants={
  scaled:{secondHunter:true},
  current:{},two:{secondHunter:true},range:{range:true},noise:{noise:true},
  collapse:{lateCollapse:true},twoRange:{secondHunter:true,range:true},
  twoCollapse:{secondHunter:true,lateCollapse:true},
  all:{secondHunter:true,range:true,noise:true,lateCollapse:true}
};
const count=Number(process.argv[2]||500);
const offset=Number(process.env.OFFSET||0);
const names=process.argv.length>3?process.argv.slice(3):Object.keys(variants);
for(const name of names){
  if(!variants[name])throw Error(name);
  E.tuning={...E.defaultTuning(),...variants[name]};
  E.modes.Expert.huntRange=E.tuning.range?3:2;
  for(const players of [2,3,4]){
    if(name==='scaled'){
      E.modes.Expert.huntRange=players===2?2:3;
      E.tuning.noise=players===4;
      E.tuning.lateCollapse=players===4;
    }
    E.modes.Expert.pursuit=name==='scaled'&&players===4?[1,2,2,3,3,3]:[1,1,2,2,3,3];
    let wins=0,hits=0,clean=0,gate=0;
    for(let i=0;i<count;i++){
      E.rng=mulberry32(100000*players+offset+i);
      const r=playGame('Expert',players);
      if(r.lost==='turn cap')throw Error('stalled');
      wins+=Number(r.won);hits+=r.hits;clean+=Number(r.stars===3);gate+=Number(!!r.openRound);
    }
    console.log([name,players,count,wins,clean,gate,hits].join(','));
  }
}
