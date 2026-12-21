const HIVE_API = (['localhost', '127.0.0.1'].includes(location.hostname)
  && new URLSearchParams(location.search).get('hive')) || 'https://hive.rangeerts.me';
const hiveSeen = new Set();
let hiveProjection = null;
let latestPoints = null;

function escapeHTML(str) {
  return (str || '').replace(/[&<>'"]/g, t => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[t] || t));
}

function timeSince(date) {
  const s = Math.floor((new Date() - date) / 1000);
  if (s > 86400) return Math.floor(s / 86400) + 'd ago';
  if (s > 3600) return Math.floor(s / 3600) + 'h ago';
  if (s > 60) return Math.floor(s / 60) + 'm ago';
  return Math.max(0, s) + 's ago';
}

function renderHivePoints() {
  const g = document.getElementById('hivePoints');
  if (!g || !hiveProjection || !latestPoints) return;
  const max = Math.max(1, ...latestPoints.map(p => p.n));
  g.innerHTML = latestPoints.map(p => {
    const xy = hiveXY(p.lon, p.lat);
    if (!xy) return '';
    const r = 2 + 6 * Math.sqrt(p.n / max);
    return `<circle cx="${xy[0].toFixed(1)}" cy="${xy[1].toFixed(1)}" r="${r.toFixed(1)}" fill="#ef4444" fill-opacity="0.65"><title>${Number(p.n)} hits</title></circle>`;
  }).join('');
}

async function drawHiveMap() {
  const svg = document.getElementById('hiveMap');
  try {
    const worldPromise = fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json').then(r => r.json());
    for (let i = 0; i < 50 && !(window.d3 && d3.geoPath && window.topojson); i++) {
      await new Promise(r => setTimeout(r, 50));
    }
    const world = await worldPromise;
    hiveProjection = d3.geoNaturalEarth1().fitSize([960, 500], { type: 'Sphere' });
    const path = d3.geoPath(hiveProjection);
    const land = topojson.feature(world, world.objects.countries);
    const borders = topojson.mesh(world, world.objects.countries, (a, b) => a !== b);
    svg.innerHTML = `
      <path d="${path({ type: 'Sphere' })}" fill="#0c0d10" stroke="#262830"/>
      <path d="${path(land)}" fill="#252830"/>
      <path d="${path(borders)}" fill="none" stroke="#0c0d10" stroke-width="0.5"/>
      <g id="hivePoints"></g>
      <g id="hivePings"></g>`;
    renderHivePoints();
  } catch (e) {
    document.getElementById('hiveMapNote').textContent = 'Map unavailable';
  }
}

function hiveXY(lon, lat) {
  if (!hiveProjection || lon == null || lat == null) return null;
  const p = hiveProjection([lon, lat]);
  return p && isFinite(p[0]) && isFinite(p[1]) ? p : null;
}

function hiveList(id, rows) {
  const el = document.getElementById(id);
  if (!rows || !rows.length) { el.innerHTML = '<li class="text-[#7a7872]">Nothing yet</li>'; return; }
  el.innerHTML = rows.map(r => `
    <li class="flex justify-between gap-4">
      <span class="text-[#141413] truncate">${escapeHTML(r.k)}</span>
      <span class="text-[#7a7872] shrink-0">${Number(r.n).toLocaleString()}</span>
    </li>`).join('');
}

async function refreshHiveStats() {
  try {
    const res = await fetch(`${HIVE_API}/stats`);
    if (!res.ok) throw new Error(res.status);
    const s = await res.json();
    document.getElementById('hiveTotal').textContent = Number(s.total_24h).toLocaleString();
    document.getElementById('hiveSources').textContent = Number(s.unique_sources_24h).toLocaleString();
    document.getElementById('hiveCountry').textContent = (s.top_countries[0] && s.top_countries[0].k) || '–';
    hiveList('hivePasswords', s.top_passwords);
    hiveList('hivePaths', s.top_paths);
    hiveList('hiveUsers', s.top_usernames);

    latestPoints = s.points_24h;
    renderHivePoints();
  } catch (e) {}
}

async function refreshHiveFeed() {
  const feed = document.getElementById('hiveFeed');
  const status = document.getElementById('hiveStatus');
  try {
    const res = await fetch(`${HIVE_API}/recent?limit=12`);
    if (!res.ok) throw new Error(res.status);
    const events = await res.json();
    status.textContent = 'Live · updates every minute';
    if (!events.length) { feed.innerHTML = '<div class="text-[#7a7872]">Waiting for the first attackers...</div>'; return; }

    const pings = document.getElementById('hivePings');
    const firstLoad = hiveSeen.size === 0;
    feed.innerHTML = events.map(e => {
      const key = `${e.ts}|${e.ip_masked}|${e.username}|${e.password}|${e.path}`;
      const isNew = !hiveSeen.has(key);
      hiveSeen.add(key);
      if (isNew && !firstLoad && pings) {
        const xy = hiveXY(e.lon, e.lat);
        if (xy) {
          const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          c.setAttribute('cx', xy[0]); c.setAttribute('cy', xy[1]); c.setAttribute('r', 4);
          c.setAttribute('fill', 'none'); c.setAttribute('stroke', '#ef4444'); c.setAttribute('stroke-width', 1.5);
          c.classList.add('hive-ping');
          pings.appendChild(c);
          setTimeout(() => c.remove(), 5000);
        }
      }
      const what = e.service === 'ssh'
        ? `<span class="text-[#7a7872]">SSH</span> ${escapeHTML(e.username)} <span class="text-[#7a7872]">/</span> ${escapeHTML(e.password)}`
        : `<span class="text-[#7a7872]">HTTP</span> ${escapeHTML(e.method)} ${escapeHTML(e.path)}`;
      const when = timeSince(new Date(Math.min(e.ts * 1000, Date.now())));
      return `
        <div class="flex justify-between items-start gap-4 border-l-2 ${isNew && !firstLoad ? 'border-red-600' : 'border-[#d4d1c9]'} pl-3 py-0.5">
          <div class="text-[#141413] truncate">${what}</div>
          <div class="text-[#7a7872] shrink-0 text-[10px] uppercase tracking-wider">${escapeHTML(e.country || '??')} · ${when}</div>
        </div>`;
    }).join('');
    if (hiveSeen.size > 2000) hiveSeen.clear();
  } catch (e) {
    status.textContent = 'Offline';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  drawHiveMap();
  refreshHiveStats();
  refreshHiveFeed();
  setInterval(refreshHiveFeed, 30000);
  setInterval(refreshHiveStats, 60000);
});
