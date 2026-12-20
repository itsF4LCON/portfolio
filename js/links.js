(() => {
  const btn = document.getElementById('copyLinkBtn');
  if (!btn) return;
  const url = 'https://xivlabs.tech/links';
  let timer = null;
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    btn.textContent = 'Copied ✓';
    clearTimeout(timer);
    timer = setTimeout(() => {
      btn.textContent = 'Copy URL';
    }, 1600);
  });
})();
