const REPOS = [
  {
    key: 'photocraft',
    name: 'PhotoCraft',
    tag: 'Pure Rust',
    slug: 'storytold/photocraft',
    fallbackStars: '85k ★',
    summary: '40 merged · 9 review',
    desc: 'Clean-room Photoshop in pure Rust — credited across v0.7.0, v0.8.2, and v0.9.0.',
    allPrsUrl: 'https://github.com/storytold/photocraft/pulls?q=author%3AitsF4LCON',
    allPrsLabel: 'All 49 PRs on GitHub ↗',
    prs: [
      { id: 4563, status: 'merged', title: 'A New Brush Preset dialog for every way of making a preset' },
      { id: 4705, status: 'merged', title: "Load Files into Stack: Photoshop's dialog with a Source Files list" },
      { id: 3545, status: 'merged', title: 'History panel snapshots: camera button, snapshot rows and scripting' },
      { id: 4371, status: 'merged', title: 'Smart Filters: select a filter and drag it onto another smart object' }
    ]
  },
  {
    key: 'nushell',
    name: 'nushell',
    tag: 'Shell',
    slug: 'nushell/nushell',
    fallbackStars: '41k ★',
    summary: '1 merged',
    desc: 'Structured-pipeline shell in Rust.',
    prs: [
      { id: 19205, status: 'merged', title: 'open/save: a clear error suggesting def when a converter is an alias' }
    ]
  },
  {
    key: 'ruxen',
    name: 'ruxen',
    tag: 'HTTP Server',
    slug: 'gvozdetsky/ruxen',
    fallbackStars: 'Rust',
    summary: '1 merged',
    desc: 'nginx-compatible HTTP server and reverse proxy in Rust.',
    prs: [
      { id: 271, status: 'merged', title: "One status reason table, matching nginx's ngx_http_status_lines[]" }
    ]
  },
  {
    key: 'rfd',
    name: 'rfd',
    tag: 'Desktop',
    slug: 'PolyMeilex/rfd',
    fallbackStars: 'Rust',
    summary: '1 in review',
    desc: 'Native file dialogs for Rust — the dialog crate PhotoCraft uses.',
    prs: [
      { id: 341, status: 'review', title: "xdg: apply the save dialog's selected filter to the file extension" }
    ]
  }
];

const STAR_CACHE_KEY = 'repo-stars-v1';
let openKey = 'photocraft';
let starMap = {};

function escapeHTML(str) {
  return (str || '').replace(/[&<>'"]/g, t => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[t] || t));
}

function renderAccordion() {
  const root = document.getElementById('ossAccordion');
  if (!root) return;

  if (!root.children.length) {
    root.innerHTML = REPOS.map((repo, idx) => {
      const isOpen = repo.key === openKey;
      const stars = starMap[repo.slug] || repo.fallbackStars;
      const panelId = `panel-${repo.key}`;
      const prsHtml = repo.prs.map(pr => {
        const isMerged = pr.status === 'merged';
        const dot = isMerged ? 'text-[#141413]' : 'text-[#c2410c]';
        const label = isMerged ? 'MERGED' : 'IN REVIEW';
        return `
          <a href="https://github.com/${repo.slug}/pull/${pr.id}" target="_blank" rel="noopener" class="oss-pr-row group">
            <div class="flex items-baseline gap-3 min-w-0">
              <span class="font-mono text-[11px] text-[#7a7872] shrink-0">#${pr.id}</span>
              <span class="text-sm text-[#141413] font-light group-hover:underline underline-offset-4 truncate">${escapeHTML(pr.title)}</span>
            </div>
            <span class="font-mono text-[9px] uppercase tracking-widest shrink-0 ${dot}">● ${label}</span>
          </a>`;
      }).join('');

      return `
        <div data-repo-item="${repo.key}">
          <button type="button" data-toggle="${repo.key}" aria-expanded="${isOpen}" aria-controls="${panelId}" class="oss-row-btn">
            <div class="flex items-baseline gap-4 min-w-0">
              <span class="font-mono text-[11px] text-[#7a7872] shrink-0">0${idx + 1}</span>
              <span class="font-editorial text-2xl sm:text-3xl text-[#141413] leading-none">${escapeHTML(repo.name)}</span>
              <span class="hidden sm:inline font-mono text-[10px] uppercase tracking-widest text-[#7a7872]">${escapeHTML(repo.tag)}</span>
            </div>
            <div class="flex items-baseline gap-4 shrink-0 font-mono text-[10px] uppercase tracking-wider text-[#7a7872]">
              <span data-role="stars" class="hidden sm:inline text-[#141413]">${escapeHTML(stars)}</span>
              <span>${escapeHTML(repo.summary)}</span>
              <span data-role="chevron" class="text-sm text-[#141413] w-3 text-center" aria-hidden="true">${isOpen ? '−' : '+'}</span>
            </div>
          </button>

          <div id="${panelId}" class="${isOpen ? '' : 'hidden'} bg-[#f4f2ec]/55 border-t border-[#e2dfd7] px-4 sm:px-8 py-5 space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <p class="text-xs sm:text-sm text-[#3f3e3b] font-light">${escapeHTML(repo.desc)}</p>
              <div class="flex flex-wrap items-center gap-4 shrink-0 font-mono text-[10px] uppercase tracking-wider">
                ${repo.allPrsUrl ? `<a href="${repo.allPrsUrl}" target="_blank" rel="noopener" class="text-[#141413] underline underline-offset-4 hover:opacity-60">${escapeHTML(repo.allPrsLabel)}</a>` : ''}
                <a href="https://github.com/${repo.slug}" target="_blank" rel="noopener" class="text-[#7a7872] hover:text-[#141413] transition-colors">Repo ↗</a>
              </div>
            </div>
            <div class="divide-y divide-[#e2dfd7] border-t border-[#e2dfd7]">
              ${prsHtml}
            </div>
          </div>
        </div>`;
    }).join('');
    return;
  }

  REPOS.forEach(repo => {
    const item = root.querySelector(`[data-repo-item="${repo.key}"]`);
    if (!item) return;
    const isOpen = repo.key === openKey;
    const btn = item.querySelector(`[data-toggle="${repo.key}"]`);
    const panel = document.getElementById(`panel-${repo.key}`);
    const chev = item.querySelector('[data-role="chevron"]');
    const starsEl = item.querySelector('[data-role="stars"]');
    if (btn) btn.setAttribute('aria-expanded', String(isOpen));
    if (panel) panel.classList.toggle('hidden', !isOpen);
    if (chev) chev.textContent = isOpen ? '−' : '+';
    if (starsEl) starsEl.textContent = starMap[repo.slug] || repo.fallbackStars;
  });
}

document.getElementById('ossAccordion')?.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-toggle]');
  if (!btn) return;
  const key = btn.dataset.toggle;
  openKey = openKey === key ? null : key;
  renderAccordion();
});

async function syncStars() {
  try {
    const cached = JSON.parse(sessionStorage.getItem(STAR_CACHE_KEY) || 'null');
    if (cached && (Date.now() - cached.ts) < 10 * 60 * 1000) {
      starMap = cached.stars || {};
      renderAccordion();
      return;
    }
  } catch {}

  await Promise.all(REPOS.map(async (r) => {
    try {
      const res = await fetch(`https://api.github.com/repos/${r.slug}`);
      if (!res.ok) return;
      const d = await res.json();
      if (typeof d.stargazers_count === 'number') {
        const n = d.stargazers_count;
        starMap[r.slug] = n >= 1000 ? `${Math.round(n / 1000)}k ★` : `${n} ★`;
      }
    } catch {}
  }));

  try {
    sessionStorage.setItem(STAR_CACHE_KEY, JSON.stringify({ ts: Date.now(), stars: starMap }));
  } catch {}
  renderAccordion();
}

renderAccordion();
syncStars();
