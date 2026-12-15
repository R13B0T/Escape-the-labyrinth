// Team rotation is independent of the maze's RNG stream and local unlocks.
function dailyTeam(day) {
  const teams = [
    [1, 3, 4],
    [2, 7, 1],
    [8, 5, 0],
    [4, 6, 3],
    [1, 8, 5],
    [7, 2, 4],
    [3, 0, 6],
  ];
  // Keep already issued challenges intact. The first new team starts at midnight AEST.
  if (day >= '2026-12-16') {
    teams[2] = [8, 12, 0];
    teams[6] = [3, 0, 12];
  }
  return teams[Math.floor(Date.parse(day + 'T00:00:00Z') / 86400000) % teams.length];
}
function formatTime(ms) {
  const sec = Math.floor(ms / 1000);
  return [Math.floor(sec / 60), sec % 60].map((n) => String(n).padStart(2, '0')).join(':');
}
function chapterTime(ms) {
  return formatTime(ms) + '.' + String(ms % 1000).padStart(3, '0');
}
function raceTime() {
  if (!s?.race?.started) return 0;
  return s.race.elapsed ?? Math.max(0, Date.now() - s.race.started);
}
function startClock() {
  if (!s?.race || s.race.started || !running() || !$('.game.on .race-time')) return;
  s.race.started = Date.now();
  save();
}
function stopRace() {
  if (s?.race?.started && s.race.elapsed == null && (s.won || s.lost)) s.race.elapsed = raceTime();
}
setInterval(() => {
  if (!s?.race?.started || !running()) return;
  const clock = $('.game.on .race-time');
  if (clock) clock.textContent = formatTime(raceTime());
}, 500);
// Only today's selection follows the clock. Dated challenges, replays and
// active races keep their original layouts even after midnight.
let dailyRefresh;
function refreshDailyMenu() {
  const day = $('#overlay.on .daily-sheet')?.dataset.currentDay;
  if (!day || day === today()) return false;
  dailyMenu();
  return true;
}
window.addEventListener('pageshow', refreshDailyMenu);
document.addEventListener('visibilitychange', refreshDailyMenu);
function dailyMenu(challengeDay = null, target = null) {
  if (busy) return;
  const day = challengeDay ?? today();
  const best = record.times?.[day];
  const inProgress = running() && s.daily === day && s.race;
  sheet(
    'Daily maze',
    `
    <div class="daily-date">${icon('mark', 19)} ${day} · Standard · AEST</div>
    ${target != null ? `<div class="target">Time to beat <strong>${formatTime(target)}</strong></div>` : ''}
    ${teamStrip(dailyTeam(day))}
    <p>Same tiles, team and starting positions for everyone. Resets at midnight AEST. The timer starts after the briefing and keeps running if you leave.</p>
    ${best != null ? `<div class="target">Personal best <strong>${formatTime(best)}</strong></div>` : ''}
    ${inProgress ? row('Resume daily maze', "show('game')", formatTime(raceTime())) : ''}
    <button class="gold" id="start-daily">Start daily maze</button>
    ${shareButton(day, best)}
  `,
  );
  $('#start-daily').onclick = () => newDaily(challengeDay, target);
  $('.sheet').classList.add('daily-sheet');
  clearTimeout(dailyRefresh);
  if (!challengeDay) {
    $('.daily-sheet').dataset.currentDay = day;
    const midnight = Date.parse(day + 'T00:00:00Z') + 86400000 - aestOffset;
    dailyRefresh = setTimeout(refreshDailyMenu, Math.max(0, midnight - Date.now()));
  }
}
function newDaily(day = null, target = null) {
  if (day == null && refreshDailyMenu()) return;
  draft = { chapter: null, daily: day ?? today(), currentDaily: day == null, target };
  confirmStart();
}
function raceResult() {
  if (s.race?.elapsed == null) return '';
  const { elapsed, target } = s.race;
  if (s.chapter != null) {
    const comparison =
      target == null ? '' : (s.personalBest ? 'Previous best' : 'Best') + ' · ' + chapterTime(target);
    const message = [s.personalBest ? 'New personal best' : '', comparison].filter(Boolean).join('  ·  ');
    return `<div class="target">${s.won ? 'Clear time' : 'Time'} <strong>${chapterTime(elapsed)}</strong></div>${message ? '<small>' + message + '</small>' : ''}`;
  }
  const outcome =
    target == null
      ? ''
      : Math.floor(elapsed / 1000) === Math.floor(target / 1000)
        ? 'Tied'
        : elapsed < target
          ? 'Time beaten'
          : 'Time to beat';
  return (
    `<div class="target">${s.daily} <strong>${formatTime(elapsed)}</strong></div>` +
    (s.won
      ? `<small>${s.personalBest ? 'New personal best' : 'Best · ' + formatTime(record.times[s.daily])}${outcome ? ' · ' + outcome + ' ' + formatTime(target) : ''}</small>` +
        shareButton(s.daily, elapsed)
      : '')
  );
}
function shareButton(day, ms) {
  return `<button class="share-daily quiet" onclick="shareDaily(this,'${day}',${ms ?? null})">${icon('share', 20)} ${ms == null ? 'Challenge a friend' : 'Share time'}</button>`;
}
function challengeURL(day, ms) {
  const url = new URL('Escape-the-Labyrinth.html', location.href);
  url.hash = 'daily=' + day + (ms == null ? '' : '&time=' + Math.floor(ms / 1000));
  return url.href;
}
async function shareDaily(button, day, ms) {
  if (refreshDailyMenu()) return;
  const url = challengeURL(day, ms);
  const text = `Escape the Labyrinth · ${day}\n${ms == null ? 'Race me on this maze!' : 'I escaped in ' + formatTime(ms) + '. Can you beat my time?'}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Daily maze', text, url });
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(text + '\n' + url);
    button.textContent = 'Challenge copied';
  } catch {
    const field = document.createElement('textarea');
    field.readOnly = true;
    field.setAttribute('aria-label', 'Copy challenge');
    field.value = text + '\n' + url;
    button.replaceWith(field);
    field.focus();
    field.select();
  }
}
function openChallenge() {
  const params = new URLSearchParams(location.hash.slice(1));
  const day = params.get('daily');
  if (
    !day ||
    !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
    day < '1970-01-01' ||
    day > today() ||
    !Number.isFinite(Date.parse(day)) ||
    new Date(day).toISOString().slice(0, 10) !== day
  )
    return;
  const raw = params.get('time');
  const target = raw && /^\d{1,10}$/.test(raw) ? Number(raw) * 1000 : null;
  if (busy || (s?.hold && $('.game.on'))) return;
  dailyMenu(day, target);
  history.replaceState(null, '', location.pathname + location.search);
}
