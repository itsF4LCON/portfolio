(() => {
  function initTiltCard(card) {
    const glare = card.querySelector('.tcg-glare');
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const rect = card.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
      const rotY = (px - 0.5) * 18;
      const rotX = (0.5 - py) * 16;
      card.style.transform = `perspective(560px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale(1.02)`;
      if (glare) {
        glare.style.opacity = '1';
        glare.style.background = `radial-gradient(circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(255, 250, 232, 0.42) 0%, rgba(168, 214, 255, 0.16) 28%, rgba(255, 255, 255, 0) 64%)`;
      }
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
      if (glare) glare.style.opacity = '0';
    });
  }

  function boot() {
    document.querySelectorAll('[data-tilt-card]').forEach(initTiltCard);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
