const soundKey='labyrinth-sound-1';
let soundOn=false,audioContext;
try{soundOn=localStorage.getItem(soundKey)==='on';}catch{}
function enableSound(){
  if(!soundOn)return;
  const Audio=window.AudioContext??window.webkitAudioContext;
  if(!Audio)return;
  try{
    audioContext??=new Audio();
    if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
  }catch{}
}
function foley(type){
  if(!soundOn||audioContext?.state!=='running')return;
  const audio=audioContext,start=audio.currentTime;
  const settings={
    step:[130,70,.07,.055],die:[290,105,.09,.075],stone:[125,36,.26,.11],
    danger:[118,49,.23,.09],gate:[286,550,.34,.065]
  }[type];
  if(!settings)return;
  const [high,low,duration,volume]=settings;
  const oscillator=audio.createOscillator(),gain=audio.createGain();
  oscillator.type=type==='stone'?'triangle':'sine';
  oscillator.frequency.setValueAtTime(high,start);
  oscillator.frequency.exponentialRampToValueAtTime(low,start+duration);
  gain.gain.setValueAtTime(.001,start);
  gain.gain.exponentialRampToValueAtTime(volume,start+.014);
  gain.gain.exponentialRampToValueAtTime(.001,start+duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(start);oscillator.stop(start+duration);
}
document.addEventListener('pointerdown',enableSound,{passive:true});
document.addEventListener('keydown',enableSound);
