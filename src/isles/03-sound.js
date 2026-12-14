const soundKey = 'labyrinth-sound-1';
let soundOn = false,
  audioContext;
try {
  soundOn = localStorage.getItem(soundKey) === 'on';
} catch {}
function enableSound() {
  if (!soundOn) return;
  const Audio = window.AudioContext ?? window.webkitAudioContext;
  if (!Audio) return;
  try {
    audioContext ??= new Audio();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  } catch {}
}
function foley(type, delay=0) {
  if (!soundOn || audioContext?.state !== 'running') return;
  const audio = audioContext,
    start = audio.currentTime+delay;
  const settings = {
    step: [130, 70, 0.07, 0.055],
    die: [290, 105, 0.09, 0.075],
    stone: [125, 36, 0.26, 0.11],
    danger: [118, 49, 0.23, 0.09],
    gate: [286, 550, 0.34, 0.065],
  }[type];
  if (!settings) return;
  const [high, low, duration, volume] = settings;
  const oscillator = audio.createOscillator(),
    gain = audio.createGain();
  oscillator.type = type === 'stone' ? 'triangle' : 'sine';
  oscillator.frequency.setValueAtTime(high, start);
  oscillator.frequency.exponentialRampToValueAtTime(low, start + duration);
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}
document.addEventListener('pointerdown', enableSound, { passive: true });
document.addEventListener('keydown', enableSound);

// The pulse shortens as the hunt closes in. Use the existing sound preference.
let phrase = 0;
function musicPulse() {
  const ctx = audioContext;
  if (
    !soundOn ||
    ctx?.state !== 'running' ||
    document.hidden ||
    !s ||
    !$('.game.on') ||
    s.introStep != null ||
    s.lost ||
    s.won
  )
    return;
  const danger = s.openTurn ? 2 : E.minotaurPhaseDue() ? 1 : 0;
  const notes = [
    [110, 165, 220, 246.94, 329.63, 220, 165, 146.83],
    [110, 116.54, 165, 220, 116.54, 110, 164.81, 146.83],
    [146.83, 220, 293.66, 349.23, 293.66, 246.94, 220, 174.61],
  ][danger];
  const beat = phrase++ % 8;
  if (!danger && beat % 2) return;
  const tone = ctx.createOscillator(),
    amp = ctx.createGain(),
    time = ctx.currentTime;
  tone.type = danger ? 'triangle' : 'sine';
  tone.frequency.value = notes[beat] * (beat % 4 === 0 ? 0.5 : 1);
  amp.gain.setValueAtTime(0.0001, time);
  amp.gain.exponentialRampToValueAtTime(0.03, time + 0.045);
  amp.gain.exponentialRampToValueAtTime(0.0001, time + (danger ? 0.56 : 1.6));
  tone.connect(amp).connect(ctx.destination);
  tone.start();
  tone.stop(time + 1.7);
}
setInterval(musicPulse, 385);
