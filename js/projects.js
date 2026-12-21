const PROJECTS = [
  {
    id: 'hive', name: 'hive', mark: 'HV', logo: './assets/logos/hive.svg', tag: 'Fake server', category: 'Online security',
    desc: 'A fake server that pretends to be an easy target on the internet. Nobody can actually log in. It just watches bots and hackers knock on the door and plots where they come from on a live world map.',
    note: 'Runs 24/7 and feeds the live map and weekly reports. Technical details are on GitHub.',
    links: [
      { label: 'Live Attack Map', href: './hive.html', solid: true },
      { label: 'Weekly Reports', href: './reports.html' },
      { label: 'GitHub ↗', href: 'https://github.com/itsF4LCON/hive', ext: true }
    ]
  },
  {
    id: 'swordfish', name: 'swordfish', mark: 'SF', logo: './assets/logos/swordfish.svg', tag: 'Leak finder', category: 'Online security',
    desc: 'Scans a project\'s full change history to find passwords and private keys that were accidentally saved. Even if someone deleted the password later, it spots it and shows how long it was exposed.',
    note: 'Built for developers who want to catch leaks fast. Technical details are on GitHub.',
    links: [
      { label: 'GitHub ↗', href: 'https://github.com/itsF4LCON/swordfish', solid: true, ext: true }
    ]
  },
  {
    id: 'aps', name: 'aps', mark: 'AP', logo: './assets/logos/aps.svg', tag: 'Scam checker', category: 'Online security',
    desc: 'Checks links in under a second to see if a website is a fake or phishing scam. It looks for lookalike web addresses, checks known scam lists, and uses AI to flag sketchy pages before you click.',
    note: 'Try it for free in the box below. Technical details are on GitHub.',
    links: [
      { label: 'Try it below ↓', href: '#aps-demo', solid: true },
      { label: 'Get Free API Key', href: './aps-api.html' },
      { label: 'GitHub ↗', href: 'https://github.com/itsF4LCON/aps', ext: true }
    ]
  },
  {
    id: 'hive-blocklist', name: 'hive-blocklist', mark: 'BL', logo: './assets/logos/hive.svg', tag: 'Blocklist', category: 'Online security',
    desc: 'A list of internet addresses caught attacking my fake server, updated every week. Anyone running a server can load it to block those troublemakers automatically. Old entries drop off after seven days.',
    note: 'Updates automatically every week. Technical details are on GitHub.',
    links: [
      { label: 'Weekly Reports', href: './reports.html', solid: true },
      { label: 'GitHub ↗', href: 'https://github.com/itsF4LCON/hive-blocklist', ext: true }
    ]
  },
  {
    id: 'osos', name: 'OSOS', mark: 'OS', logo: './assets/logos/osos.png', tag: 'Game server OS', category: 'Gaming / Tools',
    desc: 'A lightweight desktop app and tiny built-in operating system for hosting a private Minecraft server on your own PC. Run it alongside Windows without heavy virtual machine software or sharing your home IP address.',
    note: 'Built to make self-hosting simple. Technical details are on GitHub.',
    links: [
      { label: 'GitHub ↗', href: 'https://github.com/itsF4LCON/osos', solid: true, ext: true }
    ]
  },
  {
    id: 'prodigy', name: 'Prodigy', mark: 'PR', logo: './assets/logos/prodigy.svg', tag: 'Xbox on PC', category: 'Gaming / Systems',
    desc: 'A work-in-progress tool that aims to run Xbox Series X|S games directly on a Windows PC. Instead of copying the whole console, it translates what the game needs so Windows can run it natively.',
    note: 'Early experiment in game compatibility. Technical details are on GitHub.',
    links: [
      { label: 'GitHub ↗', href: 'https://github.com/itsF4LCON/Prodigy', solid: true, ext: true }
    ]
  },
  {
    id: 'uav-control', name: 'uav-control', mark: 'UV', logo: './assets/logos/uav-control.svg', tag: 'Plane autopilot', category: 'Robotics / Flight',
    desc: 'Software that helps fly a model airplane between waypoints, keeps track of its speed and altitude, and sends live flight data back to a web dashboard and a 3D viewer on the ground.',
    note: 'Includes both a ground control screen and a 3D view. Technical details are on GitHub.',
    links: [
      { label: 'GitHub ↗', href: 'https://github.com/itsF4LCON/uav-control', solid: true, ext: true }
    ]
  },
  {
    id: 'abridge', name: 'Abridge', mark: 'AB', logo: './assets/logos/abridge.svg', tag: 'Phone webcam', category: 'Everyday tools',
    desc: 'Turns an old Android phone into a sharp, low-lag webcam for your Windows or Linux computer over a USB cable. A good way to get a better video call camera without buying a new one.',
    note: 'Just plug in with USB. Technical details are on GitHub.',
    links: [
      { label: 'GitHub ↗', href: 'https://github.com/itsF4LCON/Abridge', solid: true, ext: true }
    ]
  }
];

let selectedId = 'hive';

function escapeHTML(str) {
  return (str || '').replace(/[&<>'"]/g, t => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[t] || t));
}

function renderLogo(p, sizeClass) {
  if (p.logo) {
    return `<span class="project-logo ${sizeClass}"><img src="${escapeHTML(p.logo)}" alt="${escapeHTML(p.name)} logo"></span>`;
  }
  return `<span class="project-logo ${sizeClass}" aria-hidden="true">${escapeHTML(p.mark || p.name.slice(0, 2).toUpperCase())}</span>`;
}

function renderLedger() {
  const ledger = document.getElementById('projectLedger');
  const cur = PROJECTS.find(p => p.id === selectedId) || PROJECTS[0];

  if (!ledger.children.length) {
    ledger.innerHTML = PROJECTS.map(p => `
      <button type="button" data-id="${p.id}" aria-pressed="${p.id === cur.id}" class="ledger-row ${p.id === cur.id ? 'is-selected' : ''}">
        <span class="ledger-row-main">
          ${renderLogo(p, 'project-logo-sm')}
          <span class="font-medium text-sm truncate">${escapeHTML(p.name)}</span>
        </span>
        <span class="font-mono text-[10px] uppercase tracking-wider ledger-muted text-[#7a7872] shrink-0">${escapeHTML(p.tag)}</span>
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

  const logoEl = document.getElementById('dossierLogo');
  if (logoEl) {
    if (cur.logo) {
      logoEl.innerHTML = `<img src="${escapeHTML(cur.logo)}" alt="${escapeHTML(cur.name)} logo">`;
      logoEl.removeAttribute('aria-hidden');
    } else {
      logoEl.textContent = cur.mark || cur.name.slice(0, 2).toUpperCase();
      logoEl.setAttribute('aria-hidden', 'true');
    }
  }

  document.getElementById('dossierCategory').textContent = cur.category;
  document.getElementById('dossierTitle').textContent = cur.name;
  document.getElementById('dossierDesc').textContent = cur.desc;
  document.getElementById('dossierNote').textContent = cur.note || '';

  const actionsEl = document.getElementById('dossierActions');
  if (cur.links.length) {
    actionsEl.innerHTML = cur.links.map(l => `
      <a href="${l.href}" ${l.ext ? 'target="_blank" rel="noopener"' : ''} class="${l.solid ? 'mono-btn-solid' : 'mono-btn'}">${escapeHTML(l.label)}</a>
    `).join('');
  } else {
    actionsEl.innerHTML = '';
  }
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
