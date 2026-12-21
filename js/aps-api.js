document.addEventListener('DOMContentLoaded', () => {
  const generateBtn   = document.getElementById('generate-btn');
  const generateLabel = document.getElementById('generate-label');
  const keyBox        = document.getElementById('key-box');
  const keyActions    = document.getElementById('key-actions');
  const copyBtn       = document.getElementById('copy-btn');
  const keyError      = document.getElementById('key-error');
  let currentKey      = '';

  let busy = false;
  generateBtn.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    generateBtn.setAttribute('aria-busy', 'true');
    generateBtn.classList.add('opacity-50');
    generateLabel.textContent = 'Generating…';
    keyError.classList.add('hidden');
    keyBox.style.display = 'none';
    keyActions.classList.add('hidden');
    try {
      const res = await fetch('https://api.rangeerts.me/keygen', { method: 'POST' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      currentKey = data.key;
      keyBox.textContent = currentKey;
      keyBox.style.display = 'block';
      keyActions.classList.remove('hidden');
      generateLabel.textContent = 'Generate Another';
      copyBtn.focus();
    } catch (err) {
      keyError.textContent = 'Failed to generate key. Please try again.';
      keyError.classList.remove('hidden');
      generateLabel.textContent = 'Generate Key';
      generateBtn.focus();
    } finally {
      busy = false;
      generateBtn.removeAttribute('aria-busy');
      generateBtn.classList.remove('opacity-50');
    }
  });

  copyBtn.addEventListener('click', async () => {
    if (!currentKey) return;
    try {
      await navigator.clipboard.writeText(currentKey);
      const span = copyBtn.querySelector('span');
      span.textContent = 'Copied!';
      setTimeout(() => { span.textContent = 'Copy Key'; }, 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = currentKey;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
  });
});
