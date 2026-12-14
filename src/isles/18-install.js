// Only prompt from a hosted page. Installed copies and downloads need no reminder.
const hosted = /^https?:$/.test(location.protocol);
const installedMode = matchMedia('(display-mode: standalone)');
const appleTouch =
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const reminderKey = 'labyrinth-home-dismissed';
let offer = null,
  installed = false,
  hiddenTip = false;
try {
  hiddenTip = localStorage.getItem(reminderKey) === 'on';
} catch {}
function installedApp() {
  return installed || navigator.standalone === true || installedMode.matches;
}
function hideReminder() {
  hiddenTip = true;
  preference(reminderKey, true);
  refreshReminder();
}
function refreshReminder() {
  const tip = $('#install-tip');
  const mobile = appleTouch || navigator.maxTouchPoints > 0 || /Android/.test(navigator.userAgent);
  const show = hosted && !installedApp() && !hiddenTip && (mobile || offer);
  tip.hidden = !show;
  $('.home').classList.toggle('suggest-install', !!show);
}
function installGuide() {
  if (!hosted || installedApp()) return;
  let steps;
  if (appleTouch) {
    steps = [
      'Open this game in Safari.',
      'Tap Share. If it’s hidden, tap More first.',
      'Choose Add to Home Screen, turn on Open as Web App if shown, then tap Add.',
    ];
  } else if (/Android/.test(navigator.userAgent)) {
    steps = [
      'Open this game in Chrome.',
      'Tap the three-dot menu.',
      'Choose Add to Home screen, then Install or Create shortcut.',
    ];
  } else {
    steps = [
      'Open the browser menu.',
      'Choose Install app or Add to Home Screen if available. In Safari on Mac, choose File → Add to Dock.',
    ];
  }
  sheet(
    'Add to Home Screen',
    (offer ? '<button class="gold" id="install-now" onclick="requestInstall()">Install game</button>' : '') +
      '<ol class="install-steps">' +
      steps.map((t) => '<li>' + t + '</li>').join('') +
      '</ol>' +
      '<p>Open the new icon to play. Your browser and Home Screen may keep separate saves.</p>' +
      row('Dismiss reminder', 'hideReminder();closeSheet()'),
  );
}
async function requestInstall() {
  const current = offer;
  if (!current) return installGuide();
  offer = null;
  try {
    await current.prompt();
    if ((await current.userChoice).outcome === 'accepted') {
      installed = true;
      hideReminder();
      closeSheet();
      return;
    }
  } catch {}
  if ($('#overlay').classList.contains('on') && $('#install-now')) installGuide();
}
if (hosted) {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    offer = e;
    refreshReminder();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    offer = null;
    hideReminder();
    if ($('#install-now')) closeSheet();
  });
  installedMode.addEventListener?.('change', refreshReminder);
  const link = document.createElement('link');
  link.rel = 'manifest';
  link.href = './manifest.webmanifest';
  document.head.append(link);
}
refreshReminder();
