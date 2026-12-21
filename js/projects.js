const PROJECTS = [
  {
    id: 'hive', name: 'hive', lang: 'Rust', category: 'Threat Intelligence',
    stack: 'Rust · Cloudflare Workers · D3 · TopoJSON',
    desc: 'Low-interaction SSH and HTTP honeypot (0 logins permitted) streaming live telemetry to a Cloudflare Worker map.',
    preview: [
      '$ hive --listen 0.0.0.0:22,80',
      '[OK] ssh decoy armed (0 logins permitted)',
      '[OK] http nginx decoy armed',
      '[TX] telemetry -> hive.rangeerts.me'
    ],
    links: [
      { label: 'Live Attack Map', href: './hive.html', solid: true },
      { label: 'Weekly Reports', href: './reports.html' },
      { label: 'GitHub ↗', href: 'https://github.com/itsF4LCON/hive', ext: true }
    ]
  },
  {
    id: 'swordfish', name: 'swordfish', lang: 'Rust', category: 'Secret Scanning',
    stack: 'Rust · gix · Aho-Corasick · rayon',
    desc: 'Git history secret scanner and leak-timeline mapper. 35k commits / 71k blobs in ~1 s; 94.3% recall, 99.5% precision (0.968 F1).',
    preview: [
      '$ swordfish scan ./repo',
      '● [1/2] aws-access-key-id  AKIA****  [REMOVED, STILL IN HISTORY]',
      '  introduced 2025-03-05 · removed 2025-03-26 · exposed 21.00 days',
      '  reachable  refs/heads/main, refs/tags/v1.0.0'
    ],
    links: [
      { label: 'GitHub ↗', href: 'https://github.com/itsF4LCON/swordfish', solid: true, ext: true }
    ]
  },
  {
    id: 'aps', name: 'aps', lang: 'Rust', category: 'Threat Intelligence',
    stack: 'Rust · Cloudflare Workers · D1 · KV · Workers AI',
    desc: 'Edge anti-phishing URL scanner (~100 ms cached, ~500 ms cold) combining URL signals, OpenPhish, and Llama 3.1 on Workers AI.',
    preview: [
      'POST https://api.rangeerts.me/scan',
      '{"url":"https://paypa1-login.com/verify"}',
      '-> BLOCKED (104ms) // homoglyph + brand lookalike'
    ],
    links: [
      { label: 'Get Free API Key', href: './aps-api.html', solid: true },
      { label: 'Try Live ↓', href: '#aps-demo' },
      { label: 'GitHub ↗', href: 'https://github.com/itsF4LCON/aps', ext: true }
    ]
  },
  {
    id: 'hive-blocklist', name: 'hive-blocklist', lang: 'Python', category: 'Threat Intelligence',
    stack: 'Python · GitHub Actions · ipset / iptables / nginx',
    desc: 'Self-updating weekly blocklist of IPs hitting hive in iptables, nginx, and plain-text formats (7-day expiry).',
    preview: [
      'curl -fsSL .../hive-blocklist/main/lists/ipset.txt | sudo ipset restore',
      'sudo iptables -I INPUT -m set --match-set hive-blocklist src -j DROP'
    ],
    links: [
      { label: 'Weekly Reports', href: './reports.html', solid: true },
      { label: 'GitHub ↗', href: 'https://github.com/itsF4LCON/hive-blocklist', ext: true }
    ]
  },
  {
    id: 'claude-bounty', name: 'claude-bounty', lang: 'Python', category: 'AppSec Guardrails',
    stack: 'Python · Claude Code Hooks · PreToolUse · SCOPE.md',
    desc: 'Fail-closed PreToolUse scope guardrail for Claude Code that blocks Bash, WebFetch, and WebSearch outside SCOPE.md.',
    preview: [
      '[PreToolUse] scope_guard.py -> checking target vs SCOPE.md',
      '  in-scope   : *.example-program.com  [ALLOWED]',
      '  out-of-scope: prod.unrelated.net    [BLOCKED: fail-closed]'
    ],
    links: [
      { label: 'GitHub ↗', href: 'https://github.com/itsF4LCON/claude-bounty', solid: true, ext: true }
    ]
  },
  {
    id: 'prodigy', name: 'Prodigy', lang: 'Rust', category: 'Systems / Emulation',
    stack: 'Rust · D3D12 · HLSL/DXIL · Win64',
    desc: 'Xbox Series X|S → Windows compatibility layer in Rust (no CPU emulation) with RDNA2 → DXIL shader recompilation and CoW VFS.',
    preview: [
      '$ prodigy run D:\\Games\\MyTitle',
      '[VFS] CoW overlay mounted (GAME:, S:\\, T:\\)',
      '[GPU] RDNA2 -> DXIL (vs_6_6 mesh fallback + Wave64->Wave32)'
    ],
    links: [
      { label: 'GitHub ↗', href: 'https://github.com/itsF4LCON/Prodigy', solid: true, ext: true }
    ]
  },
  {
    id: 'uav-control', name: 'uav-control', lang: 'Python', category: 'Robotics / Flight',
    stack: 'Python · Godot 4 · MAVLink · Raspberry Pi 5',
    desc: '6-DOF fixed-wing autopilot (L1/TECS), Web GCS, and Godot 4 3D telemetry viewer over 921,600 baud MAVLink.',
    preview: [
      '$ python3 pi5_bridge.py --mavlink /dev/ttyAMA0 --baud 921600',
      '[L1/TECS] climb -> WP1(7,5) -> WP2(-6,-4) -> RTH glide',
      '[GCS] http://127.0.0.1:8080 · UDP telemetry active'
    ],
    links: [
      { label: 'GitHub ↗', href: 'https://github.com/itsF4LCON/uav-control', solid: true, ext: true }
    ]
  },
  {
    id: 'abridge', name: 'Abridge', lang: 'Python', category: 'Hardware / Video',
    stack: 'Android Camera2 · MediaCodec H.264 · PyAV · ADB',
    desc: 'USB hardware H.264 virtual webcam for Windows and Linux from an old Android phone (0 CPU pixel copies, <2 ms decode).',
    preview: [
      '$ python main.py --1080p --headless',
      '[ADB] forward tcp:9000 -> MediaCodec H.264 (0 copies)',
      '[CAM] PyAV decode <2ms -> Virtual Camera active'
    ],
    links: [
      { label: 'GitHub ↗', href: 'https://github.com/itsF4LCON/Abridge', solid: true, ext: true }
    ]
  }
];

let selectedId = 'hive';

function escapeHTML(str) {
  return (str || '').replace(/[&<>'"]/g, t => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[t] || t));
}

function renderLedger() {
  const ledger = document.getElementById('projectLedger');
  const cur = PROJECTS.find(p => p.id === selectedId) || PROJECTS[0];

  if (!ledger.children.length) {
    ledger.innerHTML = PROJECTS.map(p => `
      <button type="button" data-id="${p.id}" aria-pressed="${p.id === cur.id}" class="ledger-row ${p.id === cur.id ? 'is-selected' : ''}">
        <span class="font-medium text-sm truncate">${escapeHTML(p.name)}</span>
        <span class="font-mono text-[10px] uppercase tracking-wider ledger-muted text-[#7a7872] shrink-0">${escapeHTML(p.lang)}</span>
      </button>
    `).join('');

    ledger.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-id]');
      if (!btn) return;
      selectedId = btn.dataset.id;
      renderLedger();
      if (window.innerWidth < 1024) {
        document.getElementById('dossierPane')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });

    ledger.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const btns = [...ledger.querySelectorAll('[data-id]')];
      const i = btns.indexOf(document.activeElement);
      if (i === -1) return;
      e.preventDefault();
      const next = btns[(i + (e.key === 'ArrowDown' ? 1 : btns.length - 1)) % btns.length];
      next.focus();
      selectedId = next.dataset.id;
      renderLedger();
    });
  } else {
    ledger.querySelectorAll('[data-id]').forEach(btn => {
      const active = btn.dataset.id === cur.id;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  document.getElementById('dossierCategory').textContent = cur.category;
  document.getElementById('dossierTitle').textContent = cur.name;
  document.getElementById('dossierDesc').textContent = cur.desc;
  document.getElementById('dossierStack').textContent = cur.stack;

  const prev = document.getElementById('dossierPreview');
  if (cur.image) {
    prev.innerHTML = `<img src="${cur.image}" alt="${escapeHTML(cur.name)}" class="w-full max-h-56 object-cover border border-[#e2dfd7]">`;
  } else {
    prev.innerHTML = `<pre class="paper-pre">${cur.preview.map(escapeHTML).join('\n')}</pre>`;
  }

  document.getElementById('dossierActions').innerHTML = cur.links.map(l => `
    <a href="${l.href}" ${l.ext ? 'target="_blank" rel="noopener"' : ''} class="${l.solid ? 'mono-btn-solid' : 'mono-btn'}">${escapeHTML(l.label)}</a>
  `).join('');
}

(() => {
  const form = document.getElementById('apsDemoForm');
  if (!form) return;
  const input = document.getElementById('apsDemoInput');
  const btn = document.getElementById('apsDemoBtn');
  const out = document.getElementById('apsDemoResult');

  const show = (tone, label, detail) => {
    const tones = {
      safe: 'border-emerald-700 text-emerald-900 bg-emerald-50',
      blocked: 'border-red-700 text-red-900 bg-red-50',
      info: 'border-[#d4d1c9] text-[#3f3e3b] bg-[#fbfaf7]'
    };
    out.className = `border px-4 py-3 font-mono text-xs ${tones[tone]}`;
    out.textContent = '';
    const strong = document.createElement('div');
    strong.className = 'font-medium mb-1';
    strong.textContent = label;
    const p = document.createElement('div');
    p.className = 'opacity-80 break-words';
    p.textContent = detail;
    out.append(strong, p);
  };

  let scanning = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (scanning) return;
    let url = input.value.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
    scanning = true;
    btn.setAttribute('aria-busy', 'true');
    btn.classList.add('opacity-50');
    btn.textContent = 'Scanning...';
    const started = performance.now();
    try {
      const res = await fetch('https://api.rangeerts.me/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      const ms = Math.round(performance.now() - started);
      if (res.ok) {
        const data = await res.json();
        show(data.blocked ? 'blocked' : 'safe', `${data.blocked ? 'BLOCKED' : 'SAFE'} · ${ms}ms round trip`, data.reason || '');
      } else if (res.status === 429) {
        show('info', 'RATE LIMITED', 'The demo allows 5 scans per minute. Try again shortly, or get a free API key.');
      } else {
        show('info', `ERROR ${res.status}`, (await res.text()) || 'The scanner rejected this request.');
      }
    } catch (err) {
      show('info', 'ERR_CONNECTION', 'Could not reach the aps API.');
    } finally {
      scanning = false;
      btn.removeAttribute('aria-busy');
      btn.classList.remove('opacity-50');
      btn.textContent = 'Scan URL';
    }
  });
})();

renderLedger();
