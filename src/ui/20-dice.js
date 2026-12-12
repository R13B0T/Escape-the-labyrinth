const pipMasks=[0,16,257,273,325,341,365];
const cubeAngles=[[0,0],[0,0],[0,-90],[-90,0],[90,0],[0,90],[0,180]];
function dieFace(roll,label){
  return `<span class="rolled" data-roll="${roll}"><span class="die-label">${escapeHtml(label)} <strong>${roll}</strong></span></span>`;
}
function tableDie(roll){
  const [x,y]=cubeAngles[roll];
  const faces=cubeAngles.slice(1).map(([faceX,faceY],i)=>`<span class="die-side" style="--fx:${-faceX}deg;--fy:${-faceY}deg">${Array.from({length:9},(_,pip)=>`<i${pipMasks[i+1]&(1<<pip)?' class="pip-on"':''}></i>`).join('')}</span>`).join('');
  return `<span class="die-shadow"></span><span class="die-block"><span class="die-view"><span class="die-cube" style="--rx:${x}deg;--ry:${y}deg">${faces}</span></span></span>`;
}

// Impact times and diminishing rebound heights, relative to the size of the board.
const rebounds=[
  {start:0,end:.29,height:.18},
  {start:.29,end:.52,height:.14},
  {start:.52,end:.71,height:.062},
  {start:.71,end:.85,height:.022},
  {start:.85,end:.94,height:.007}
];

function bounceHeight(time){
  const bounce=rebounds.find(({end})=>time<=end);
  if(!bounce)return 0;
  const t=(time-bounce.start)/(bounce.end-bounce.start);
  return bounce.start===0?bounce.height*(1-t*t):bounce.height*4*t*(1-t);
}

function animateThrow(node,board,start,duration){
  const [rx,ry]=cubeAngles[Number(node.dataset.roll)];
  const dx=start.x-parseFloat(node.style.left);
  const dy=start.y-parseFloat(node.style.top);
  const travel=[],lift=[],shade=[];
  // Sample the arcs so position, height and shadow stay in step through every impact.
  for(let step=0;step<=64;step++){
    const t=step/64,remaining=(1-t)**1.55,h=bounceHeight(t);
    travel.push({transform:`translate(${dx*remaining}px,${dy*remaining}px)`});
    lift.push({transform:`translateY(${-h*board.height}px)`});
    shade.push({transform:`scale(${1+2.7*h},${1+1.4*h})`,opacity:1-3.1*h});
  }
  const block=node.querySelector('.die-block'),cube=node.querySelector('.die-cube');
  const timing={duration,fill:'both'};
  const spinAngle=(x,y,z)=>`rotateX(${x}deg) rotateY(${y}deg) rotateZ(${z}deg)`;
  const animations=[
    node.animate(travel,timing),
    block.animate(lift,timing),
    node.querySelector('.die-shadow').animate(shade,timing),
    cube.animate([
      {transform:spinAngle(-75,35,-26)},
      {transform:spinAngle(245,172,110),offset:.29},
      {transform:spinAngle(460,365,221),offset:.52},
      {transform:spinAngle(610+rx,580+ry,318),offset:.71},
      {transform:spinAngle(694+rx,683+ry,373),offset:.85},
      {transform:spinAngle(728+rx,725+ry,355),offset:.94},
      {transform:spinAngle(720+rx,720+ry,360)}
    ],timing)
  ];
  return Promise.all(animations.map(animation=>animation.finished)).catch(()=>{}).finally(()=>{
    animations.forEach(animation=>animation.cancel());
    node.classList.remove('rolling');
    foley('die');
  });
}

function dieLanding(index,count,board){
  const column=index%2,row=Math.floor(index/2);
  if(count===1)return {x:board.width*.78,y:board.height*.66};
  return {x:board.width*(.64+.19*column),y:board.height*(row?.39:.72)};
}

async function rollOnBoard(){
  const dialog=$('dialog'),results=[...dialog.querySelectorAll('[data-roll]')];
  if(!results.length)return;
  const stage=$('stage'),board=$('board').getBoundingClientRect(),frame=stage.getBoundingClientRect();
  const tray=document.createElement('div');
  tray.className='board-roll';
  tray.setAttribute('aria-hidden','true');
  Object.assign(tray.style,{left:`${board.left-frame.left}px`,top:`${board.top-frame.top}px`,
    width:`${board.width}px`,height:`${board.height}px`});
  tray.style.setProperty('--die-size',`${Math.max(22,Math.min(45,board.width*.117))}px`);
  const wasBoardEvent=dialog.classList.contains('board-event');
  const message=document.createElement('p');
  message.className='rolling-note';
  message.setAttribute('role','status');
  message.textContent='Rolling on the board…';
  $('dialog-content').append(message);
  stage.append(tray);
  dialog.classList.add('board-event','table-rolling');
  try{
    const still=reduceMotion();
    for(let first=0;first<results.length;first+=4){
      const group=results.slice(first,first+4);
      await Promise.all(group.map(async (die,index)=>{
        if(index&&!still)await pause(eventDuration(index*145));
        const node=die.cloneNode(true),end=dieLanding(index,group.length,board);
        Object.assign(node.style,{left:`${end.x}px`,top:`${end.y}px`});
        node.insertAdjacentHTML('afterbegin',tableDie(Number(die.dataset.roll)));
        tray.append(node);
        if(still)return;
        node.classList.add('rolling');
        await animateThrow(node,board,{x:board.width*.11,y:board.height*(.82-index*.11)},eventDuration(1120+index*40));
      }));
      await pause(eventDuration(460));
      tray.replaceChildren();
    }
  }finally{
    tray.remove();
    message.remove();
    dialog.classList.remove('table-rolling');
    dialog.classList.toggle('board-event',wasBoardEvent);
  }
}
