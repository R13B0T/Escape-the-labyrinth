const soundKey = 'labyrinth-sound-1';
const musicKey = 'labyrinth-music-1';
let soundOn = false,
  musicOn = true,
  audioContext;
try {
  const previous = localStorage.getItem(soundKey);
  soundOn = previous === 'on';
  // Honour an explicit mute from before music and effects were split.
  musicOn = (localStorage.getItem(musicKey) ?? previous) !== 'off';
} catch {}
function enableSound() {
  if ((!soundOn && !musicOn) || document.hidden) return;
  const Audio = window.AudioContext ?? window.webkitAudioContext;
  if (!Audio) return;
  try {
    audioContext ??= new Audio();
    if (audioContext.state !== 'running') audioContext.resume().catch(() => {});
    syncMusic();
  } catch {}
}
function toggleAudio(music) {
  if (music) musicOn = !musicOn;
  else soundOn = !soundOn;
  preference(musicKey, musicOn);
  preference(soundKey, soundOn);
  if (musicOn || soundOn) enableSound();
  else syncMusic();
  menu();
}
function foley(type, delay = 0) {
  if (!soundOn || audioContext?.state !== 'running') return;
  const audio = audioContext,
    start = audio.currentTime + delay;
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

// Audio stays inside the offline file. Only decode the requested track. Each
// mix has matching 250 ms handles to keep MP3 padding outside the loop.
const score = {
  home: ['@home.mp3@', 84.62],
  isles: ['@isles.mp3@', 82.55],
  explore: ['@explore.mp3@', 81.28],
  hunt: ['@hunt.mp3@', 81.57],
  gate: ['@gate.mp3@', 81.81],
};
const positions = new Map();
let playing = null,
  retiring = null,
  requested = null,
  decoding = false;
function musicScene() {
  if ($('.map.on')) return 'isles';
  if (!$('.game.on') || !s) return 'home';
  if (s.won || s.lost) return s.chapter != null ? 'isles' : 'home';
  if (s.openTurn) return 'gate';
  // Intro hunts every turn. Save its cue for the actual hunt.
  if (s.monsters.length && E.mode().roundHunt && E.minotaurPhaseDue()) return 'hunt';
  return 'explore';
}
function fadeOut(seconds) {
  // Limit memory on phones when players switch scenes in quick succession.
  if (retiring) {
    retiring.stop();
    retiring = null;
  }
  if (!playing) return;
  const { name, source, volume, start, fade, offset } = playing;
  playing = null;
  const now = audioContext.currentTime;
  positions.set(name, (offset + now - start) % score[name][1]);
  const level = Math.min(1, Math.max(0, (now - start) / fade)) * 0.26;
  volume.gain.cancelScheduledValues(now);
  volume.gain.setValueAtTime(level, now);
  volume.gain.linearRampToValueAtTime(0, now + seconds);
  retiring = source;
  source.stop(now + seconds);
}
function playMusic(name, buffer) {
  const ctx = audioContext,
    now = ctx.currentTime;
  const fade = name === 'hunt' ? 0.65 : 1.2;
  const source = ctx.createBufferSource(),
    volume = ctx.createGain();
  source.buffer = buffer;
  source.loop = true;
  source.loopStart = 0.25;
  source.loopEnd = 0.25 + score[name][1];
  volume.gain.setValueAtTime(0, now);
  volume.gain.linearRampToValueAtTime(0.26, now + fade);
  source.connect(volume).connect(ctx.destination);
  source.onended = () => {
    if (retiring === source) retiring = null;
    source.disconnect();
    volume.disconnect();
  };
  const offset = positions.get(name) || 0;
  source.start(now, source.loopStart + offset);
  fadeOut(fade);
  playing = { name, source, volume, start: now, fade, offset };
}
function decodeTrack(encoded) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(encoded);
  const binary = atob(encoded),
    bytes = new Uint8Array(binary.length);
  for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
async function syncMusic(scene = musicScene()) {
  if (!audioContext) return;
  requested = musicOn ? scene : null;
  if (!requested) return playing && fadeOut(0.12);
  if (decoding) return;
  decoding = true;
  try {
    // Coalesce quick changes while decoding so a late menu track cannot
    // interrupt the game. The old track plays until the new one is ready.
    while (requested && requested !== playing?.name) {
      const name = requested;
      const encoded = score[name][0];
      const bytes = decodeTrack(encoded);
      const buffer = await audioContext.decodeAudioData(bytes.buffer);
      if (requested === name) playMusic(name, buffer);
    }
  } catch (error) {
    console.warn('Unable to play music', error);
  } finally {
    decoding = false;
  }
}
document.addEventListener('click', enableSound, { capture: true });
document.addEventListener('keydown', enableSound);
function pauseAudio() {
  if (audioContext) audioContext.suspend().catch(() => {});
}
function resumeAudio() {
  if (audioContext) enableSound();
}
document.addEventListener('visibilitychange', () => (document.hidden ? pauseAudio() : resumeAudio()));
window.addEventListener('pagehide', pauseAudio);
window.addEventListener('pageshow', resumeAudio);
