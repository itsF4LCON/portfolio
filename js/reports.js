const RAW = 'https://raw.githubusercontent.com/itsF4LCON/hive-blocklist/main';
const params = new URLSearchParams(location.search);
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const BASE = (local && params.get('src')) || RAW;
const content = document.getElementById('content');

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined && text !== null) e.textContent = text;
  return e;
}

const fmt = n => Number(n || 0).toLocaleString('en-US');

function heading(title, right) {
  const row = el('div', 'flex items-center justify-between border-b border-[#e2dfd7] pb-3');
  row.append(el('span', 'note-label text-[#141413]', title));
  if (right) row.append(el('span', 'note-label', right));
  return row;
}

function weekPath(week) {
  return /^\d{4}-W\d{2}$/.test(week) ? `${BASE}/reports/${week}.json` : null;
}

async function getJSON(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

function renderList(index) {
  content.replaceChildren(heading('All reports', String(index.length).padStart(2, '0')));
  if (!index.length) {
    content.append(el('p', 'text-sm text-[#3f3e3b] font-light', 'The first report comes out next Monday.'));
    return;
  }
  const list = el('div', 'border-t border-[#e2dfd7] divide-y divide-[#e2dfd7]');
  for (const w of index) {
    const a = el('a', 'block py-5 hover:bg-[#f4f2ec]/60 px-3 -mx-3 transition-colors group');
    a.href = `?w=${encodeURIComponent(w.week)}`;
    const top = el('div', 'flex items-center justify-between mb-2');
    top.append(el('span', 'font-mono text-[10px] uppercase tracking-wider border border-[#d4d1c9] px-2 py-0.5 text-[#141413]', w.week));
    top.append(el('span', 'font-mono text-[10px] text-[#7a7872]', `${w.period_start} → ${w.period_end}`));
    a.append(top);
    a.append(el('h3', 'font-editorial text-2xl text-[#141413] mb-1', w.title));
    a.append(el('p', 'text-sm text-[#3f3e3b] font-light mb-2', w.summary));
    a.append(el('div', 'font-mono text-[10px] uppercase tracking-wider text-[#7a7872] group-hover:text-[#141413]', 'Read report →'));
    list.append(a);
  }
  content.append(list);
}

function tile(label, value, sub, subClass) {
  const t = el('div', 'border border-[#e2dfd7] bg-[#f4f2ec]/50 p-4 space-y-1');
  t.append(el('div', 'note-label', label));
  t.append(el('div', 'text-2xl font-mono font-medium text-[#141413]', value));
  if (sub) t.append(el('div', `text-[11px] font-mono ${subClass || 'text-[#7a7872]'}`, sub));
  return t;
}

function change(pct, prev) {
  if (pct === null || pct === undefined) return [null, null];
  const sign = pct >= 0 ? '+' : '−';
  return [`${sign}${Math.abs(pct)}% vs ${prev}`, pct >= 0 ? 'up' : 'down'];
}

function topTable(title, rows, unit) {
  const box = el('div', 'border border-[#e2dfd7] p-5 space-y-3 bg-[#fbfaf7]');
  box.append(el('h3', 'note-label', title));
  if (!rows.length) { box.append(el('p', 'text-xs font-mono text-[#7a7872]', 'Nothing this week.')); return box; }
  const max = Math.max(...rows.map(r => r.n));
  for (const r of rows) {
    const row = el('div', 'space-y-1');
    const line = el('div', 'flex items-baseline justify-between gap-4 text-xs font-mono');
    line.append(el('span', 'text-[#141413] truncate', r.k));
    line.append(el('span', 'text-[#7a7872] shrink-0', `${fmt(r.n)} ${unit}`));
    const bar = el('div', 'h-1 bg-[#141413]');
    bar.style.width = `${Math.max(2, (r.n / max) * 100)}%`;
    row.append(line, bar);
    box.append(row);
  }
  return box;
}

function renderReport(r) {
  document.title = `${r.week} — hive Weekly Reports`;
  const back = el('a', 'mono-btn', '<< All reports');
  back.href = location.pathname;

  const head = el('div', 'space-y-2');
  head.append(el('div', 'note-label', `${r.period_start} → ${r.period_end}`));
  head.append(el('h2', 'font-editorial text-3xl sm:text-4xl text-[#141413]', r.title));

  const [evSub, evCls] = change(r.change.events, r.previous);
  const [ipSub, ipCls] = change(r.change.ips, r.previous);
  const tiles = el('div', 'grid grid-cols-2 md:grid-cols-4 gap-4');
  tiles.append(
    tile('Attacks', fmt(r.totals.events), evSub, evCls),
    tile('Addresses listed', fmt(r.totals.ips), ipSub, ipCls),
    tile('New this week', fmt(r.ips.new), r.previous ? `${fmt(r.ips.returning)} returning` : null),
    tile('Dropped off', fmt(r.ips.dropped), `${fmt(r.totals.ipv4)} IPv4 · ${fmt(r.totals.ipv6)} IPv6`),
  );

  const story = el('div', 'max-w-2xl space-y-3');
  for (const h of r.highlights) story.append(el('p', 'text-sm sm:text-base leading-relaxed text-[#3f3e3b] font-light', h));

  const tops = el('div', 'grid grid-cols-1 md:grid-cols-2 gap-4');
  tops.append(
    topTable('Passwords tried', r.top.passwords, '×'),
    topTable('Usernames tried', r.top.usernames, '×'),
    topTable('Web paths probed', r.top.paths, 'req'),
    topTable('Source countries', r.top.countries, 'events'),
  );

  const ipBox = el('div', 'border border-[#e2dfd7] overflow-x-auto');
  const table = el('table', 'w-full text-xs font-mono');
  const thead = el('tr', 'text-left text-[10px] text-[#7a7872] uppercase tracking-wider border-b border-[#e2dfd7]');
  for (const h of ['Address', 'SSH', 'HTTP', 'Last seen']) thead.append(el('th', 'px-4 py-3 font-normal', h));
  table.append(thead);
  for (const e of r.top_ips) {
    const tr = el('tr', 'border-b border-[#e2dfd7] last:border-0');
    const seen = e.last_seen ? new Date(e.last_seen * 1000).toISOString().slice(0, 16).replace('T', ' ') : '—';
    tr.append(el('td', 'px-4 py-2 text-[#141413]', e.ip), el('td', 'px-4 py-2', fmt(e.ssh)),
              el('td', 'px-4 py-2', fmt(e.http)), el('td', 'px-4 py-2 text-[#7a7872]', seen));
    table.append(tr);
  }
  ipBox.append(table);

  const dl = el('div', 'flex flex-wrap gap-2.5');
  for (const [name, url] of Object.entries(r.lists || {})) {
    const a = el('a', 'mono-btn', name);
    a.href = url;
    a.target = '_blank';
    dl.append(a);
  }
  const usage = el('pre', 'paper-pre',
    'curl -fsSL https://raw.githubusercontent.com/itsF4LCON/hive-blocklist/main/lists/ipset.txt | sudo ipset restore\n' +
    'sudo iptables -I INPUT -m set --match-set hive-blocklist src -j DROP');

  content.replaceChildren(
    back, head, tiles, story,
    heading('What they tried'), tops,
    heading('Busiest addresses', 'top 10'), ipBox,
    heading('Block them'), el('p', 'text-sm text-[#3f3e3b] font-light max-w-2xl',
      'These lists always hold the latest week. Each address drops off 7 days after it stops attacking.'),
    dl, usage,
  );
}

function renderError(message) {
  content.replaceChildren(el('div', 'text-xs font-mono text-[#7a7872] border border-[#e2dfd7] px-4 py-3 bg-[#f4f2ec] inline-block', message));
}

async function main() {
  const week = params.get('w');
  try {
    if (week) {
      const url = weekPath(week);
      if (!url) throw new Error('unknown week');
      renderReport(await getJSON(url));
    } else {
      renderList(await getJSON(`${BASE}/reports/index.json`));
    }
  } catch (e) {
    if (!week && e.message.startsWith('404')) renderList([]);
    else renderError(week ? `Couldn't load the report for ${week} (${e.message}).` : `Couldn't load reports (${e.message}).`);
  }
}
main();
