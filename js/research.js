const btn = document.getElementById('copyBibBtn');
const block = document.getElementById('bibBlock');
btn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(block.textContent);
    btn.textContent = 'Copied';
    setTimeout(() => { btn.textContent = 'Copy'; }, 1600);
  } catch {
    btn.textContent = 'Select manually';
    setTimeout(() => { btn.textContent = 'Copy'; }, 1600);
  }
});
