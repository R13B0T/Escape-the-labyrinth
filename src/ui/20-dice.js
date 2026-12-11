const pipMasks=[0,16,257,273,325,341,365];
const cubeAngles=[[0,0],[0,0],[0,-90],[-90,0],[90,0],[0,90],[0,180]];
function dieFace(roll,label){
  return `<span class="rolled" data-roll="${roll}"><span class="die-label">${escapeHtml(label)} <strong>${roll}</strong></span></span>`;
}
function tableDie(roll){
  const [x,y]=cubeAngles[roll];
  const faces=cubeAngles.slice(1).map(([faceX,faceY],i)=>`<span class="die-side" style="--fx:${-faceX}deg;--fy:${-faceY}deg">${Array.from({length:9},(_,pip)=>`<i${pipMasks[i+1]&(1<<pip)?' class="pip-on"':''}></i>`).join('')}</span>`).join('');
  return `<span class="die-shadow"></span><span class="die-block"><span class="die-cube" style="--rx:${x}deg;--ry:${y}deg">${faces}</span></span>`;
}
