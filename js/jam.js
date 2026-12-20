const PER_PAGE = 50;
const BAYES_M = 10;
const REPORT_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSc6nbwWMGHd1TB7xtxwOZwbbqD_gUh0PYKbZOZgfLU3tCIFtw/viewform?usp=pp_url&entry.1759487046=';
const WARNINGS = {
  'https://proplayer955.itch.io/dhamaka-11': 'Suspected AI'
};
const CATS = {
  overall:  { rank: g => g.r, val: g => g.o.toFixed(3), sort: (a, b) => a.r - b.r },
  weighted: { rank: g => g._wr, val: g => g._w.toFixed(3), sort: (a, b) => (b._w - a._w) || (a.r - b.r) },
  raw:      { rank: g => g._rr, val: g => g.or.toFixed(3), sort: (a, b) => (b.or - a.or) || (b.n - a.n) || (a.r - b.r) },
  e:        { rank: g => g.e[1], val: g => g.e[0].toFixed(3), sort: (a, b) => (a.e[1] - b.e[1]) || (a.r - b.r) },
  th:       { rank: g => g.th[1], val: g => g.th[0].toFixed(3), sort: (a, b) => (a.th[1] - b.th[1]) || (a.r - b.r) },
  au:       { rank: g => g.au[1], val: g => g.au[0].toFixed(3), sort: (a, b) => (a.au[1] - b.au[1]) || (a.r - b.r) },
  c:        { rank: g => g.c[1], val: g => g.c[0].toFixed(3), sort: (a, b) => (a.c[1] - b.c[1]) || (a.r - b.r) },
  v:        { rank: g => g.v[1], val: g => g.v[0].toFixed(3), sort: (a, b) => (a.v[1] - b.v[1]) || (a.r - b.r) },
  n:        { rank: g => g._nr, val: g => String(g.n), sort: (a, b) => (b.n - a.n) || (a.r - b.r) }
};

let games = [], rows = [], cat = 'overall', q = '', page = 1;
const open = new Set();

const searchEl = document.getElementById('search');
const tabsEl = document.getElementById('tabs');
const listEl = document.getElementById('list');
const metaEl = document.getElementById('meta');
const prevBtn = document.getElementById('prev');
const nextBtn = document.getElementById('next');

const esc = s => String(s ?? '').replace(/[&<>'"]/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;' }[m]));

function detailHtml(g) {
  const reportHref = REPORT_URL + encodeURIComponent(`${g.t} (${g.u})`);
  const reportBtn = WARNINGS[g.u] ? '' : `<a href="${reportHref}" target="_blank" rel="noopener" class="jam-report">Report AI</a>`;
  return `
    <div class="jam-scores">
      <span>Ovr <strong>#${g.r}</strong> <em>${g.o.toFixed(3)}</em></span>
      <span>Wgt <strong>#${g._wr}</strong> <em>${g._w.toFixed(3)}</em></span>
      <span>Raw <strong>#${g._rr}</strong> <em>${g.or.toFixed(3)}</em></span>
      <span>Enj <strong>${g.e[0].toFixed(2)}</strong> <em>#${g.e[1]}</em></span>
      <span>Thm <strong>${g.th[0].toFixed(2)}</strong> <em>#${g.th[1]}</em></span>
      <span>Aud <strong>${g.au[0].toFixed(2)}</strong> <em>#${g.au[1]}</em></span>
      <span>Cre <strong>${g.c[0].toFixed(2)}</strong> <em>#${g.c[1]}</em></span>
      <span>Vis <strong>${g.v[0].toFixed(2)}</strong> <em>#${g.v[1]}</em></span>
      <span>Votes <strong>${g.n}</strong></span>
    </div>
    <div class="jam-detail-actions">
      ${reportBtn}
      <a href="${esc(g.u)}" target="_blank" rel="noopener" class="mono-btn">Play ↗</a>
    </div>`;
}

function update(reset = true) {
  const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  rows = terms.length ? games.filter(g => terms.every(t => g._s.includes(t))) : [...games];
  rows.sort(CATS[cat].sort);
  if (reset) page = 1;
  if (terms.length && rows.length <= 3) rows.forEach(g => open.add(g._i));

  tabsEl.querySelectorAll('button').forEach(b => b.classList.toggle('is-active', b.dataset.cat === cat));

  const p = new URLSearchParams();
  if (q.trim()) p.set('q', q.trim());
  if (cat !== 'overall') p.set('cat', cat);
  history.replaceState(null, '', p.toString() ? `?${p}` : location.pathname);

  render();
}

function render() {
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  page = Math.min(page, pages);
  const start = (page - 1) * PER_PAGE;
  const slice = rows.slice(start, start + PER_PAGE);
  const c = CATS[cat];

  if (!slice.length) {
    listEl.innerHTML = `<div class="jam-empty">No matches.</div>`;
    metaEl.textContent = '0';
    prevBtn.disabled = nextBtn.disabled = true;
    return;
  }

  listEl.innerHTML = slice.map(g => {
    const rk = c.rank(g);
    const isOpen = open.has(g._i);
    const warn = WARNINGS[g.u];
    return `
      <div class="jam-item">
        <button type="button" class="jam-row" data-id="${g._i}" aria-expanded="${isOpen}">
          <span class="jam-rank${rk <= 3 ? ' is-top' : ''}">#${rk}</span>
          <span class="jam-main">
            <span class="jam-title">${esc(g.t)}</span>
            ${warn ? `<span class="jam-warn">${esc(warn)}</span>` : ''}
            <span class="jam-author">${esc(g.a)}</span>
          </span>
          <span class="jam-score">${c.val(g)}</span>
        </button>
        <div class="jam-detail" id="d-${g._i}" ${isOpen ? '' : 'hidden'}>${isOpen ? detailHtml(g) : ''}</div>
      </div>`;
  }).join('');

  metaEl.textContent = `${start + 1}–${start + slice.length} / ${total}`;
  prevBtn.disabled = page <= 1;
  nextBtn.disabled = page >= pages;
}

searchEl.addEventListener('input', () => { q = searchEl.value; update(true); });
tabsEl.addEventListener('click', e => {
  const b = e.target.closest('button[data-cat]');
  if (!b) return;
  cat = b.dataset.cat;
  update(true);
});
listEl.addEventListener('click', e => {
  const row = e.target.closest('button[data-id]');
  if (!row) return;
  const id = Number(row.dataset.id);
  const d = document.getElementById(`d-${id}`);
  if (open.has(id)) {
    open.delete(id);
    row.setAttribute('aria-expanded', 'false');
    d.hidden = true;
  } else {
    open.add(id);
    row.setAttribute('aria-expanded', 'true');
    if (!d.innerHTML) d.innerHTML = detailHtml(games[id]);
    d.hidden = false;
  }
});
prevBtn.addEventListener('click', () => { page--; render(); scrollTo({ top: 0, behavior: 'smooth' }); });
nextBtn.addEventListener('click', () => { page++; render(); scrollTo({ top: 0, behavior: 'smooth' }); });

(async () => {
  const p = new URLSearchParams(location.search);
  q = p.get('q') || '';
  if (CATS[p.get('cat')]) cat = p.get('cat');
  searchEl.value = q;

  const res = await fetch('./assets/mfg-jam-data.json?v=2');
  games = await res.json();
  const meanScore = games.reduce((s, g) => s + g.or, 0) / games.length;
  games.forEach((g, i) => {
    g._i = i;
    g._s = `${g.t} ${g.a}`.toLowerCase();
    g._w = (g.n * g.or + BAYES_M * meanScore) / (g.n + BAYES_M);
  });
  [...games].sort((a, b) => (b._w - a._w) || (a.r - b.r)).forEach((g, i) => { g._wr = i + 1; });
  [...games].sort((a, b) => (b.or - a.or) || (b.n - a.n) || (a.r - b.r)).forEach((g, i) => { g._rr = i + 1; });
  [...games].sort((a, b) => (b.n - a.n) || (a.r - b.r)).forEach((g, i) => { g._nr = i + 1; });
  update(true);
})();
