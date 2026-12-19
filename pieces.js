(() => {
  const DESKTOP_BP = 1200;
  let topZ = 35;

  function initDraggablePiece(el) {
    const handle = el.querySelector('[data-drag-handle]') || el;
    const desk = el.closest('.paper-desk') || el.parentElement;
    if (!desk) return;

    let dragging = false;
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let originLeft = 0;
    let originTop = 0;

    function isDesktop() {
      return window.innerWidth >= DESKTOP_BP;
    }

    function syncHandleState() {
      if (handle.tagName === 'BUTTON') {
        handle.disabled = !isDesktop();
      }
    }

    function bringToFront() {
      topZ += 1;
      el.style.zIndex = String(topZ);
    }

    function resetPosition() {
      el.style.left = '';
      el.style.top = '';
      el.style.right = '';
      el.style.bottom = '';
      el.classList.remove('is-floating', 'is-dragging', 'is-moved');
    }

    function clampPosition(left, top) {
      const deskRect = desk.getBoundingClientRect();
      const elW = el.offsetWidth;
      const elH = el.offsetHeight;
      const keepVisible = 44;
      const docW = Math.max(window.innerWidth, document.documentElement.clientWidth);
      const docH = Math.max(document.documentElement.scrollHeight, window.innerHeight);

      // Convert viewport/page bounds into .paper-desk local coordinates
      const minLeft = -deskRect.left - elW + keepVisible;
      const maxLeft = docW - deskRect.left - keepVisible;
      const minTop = -(deskRect.top + window.scrollY) + 4;
      const maxTop = docH - (deskRect.top + window.scrollY) - Math.min(elH, 48);

      return {
        left: Math.min(Math.max(left, minLeft), maxLeft),
        top: Math.min(Math.max(top, minTop), maxTop)
      };
    }

    handle.addEventListener('pointerdown', (e) => {
      if (!isDesktop()) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.target.closest('a, input, select')) return;
      if (e.target.closest('button') && e.target.closest('button') !== handle) return;

      e.preventDefault();
      bringToFront();

      const deskRect = desk.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();

      originLeft = elRect.left - deskRect.left;
      originTop = elRect.top - deskRect.top;
      startX = e.clientX;
      startY = e.clientY;

      el.style.right = 'auto';
      el.style.bottom = 'auto';
      el.style.left = `${originLeft}px`;
      el.style.top = `${originTop}px`;
      el.classList.add('is-floating', 'is-dragging', 'is-moved');

      dragging = true;
      pointerId = e.pointerId;
      handle.setPointerCapture?.(pointerId);
    });

    handle.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      const next = clampPosition(
        originLeft + (e.clientX - startX),
        originTop + (e.clientY - startY)
      );
      el.style.left = `${next.left}px`;
      el.style.top = `${next.top}px`;
    });

    function endDrag(e) {
      if (!dragging || (e && e.pointerId !== pointerId)) return;
      dragging = false;
      el.classList.remove('is-dragging');
      if (pointerId !== null) {
        try { handle.releasePointerCapture?.(pointerId); } catch (_) {}
      }
      pointerId = null;
    }

    handle.addEventListener('pointerup', endDrag);
    handle.addEventListener('pointercancel', endDrag);

    // Double-click header bar snaps piece back to its default resting spot
    handle.addEventListener('dblclick', () => {
      if (!isDesktop()) return;
      resetPosition();
    });

    // Keyboard movement: Arrow keys move piece, Enter/Space/Escape resets position
    handle.addEventListener('keydown', (e) => {
      if (!isDesktop()) return;
      const step = e.shiftKey ? 40 : 16;
      const deltas = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step]
      };
      if (e.key in deltas) {
        e.preventDefault();
        bringToFront();
        const deskRect = desk.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();
        const [dx, dy] = deltas[e.key];
        const next = clampPosition(elRect.left - deskRect.left + dx, elRect.top - deskRect.top + dy);
        el.style.right = 'auto';
        el.style.bottom = 'auto';
        el.style.left = `${next.left}px`;
        el.style.top = `${next.top}px`;
        el.classList.add('is-floating', 'is-moved');
      } else if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        resetPosition();
      }
    });

    el.addEventListener('pointerdown', () => {
      if (isDesktop()) bringToFront();
    });

    syncHandleState();

    window.addEventListener('resize', () => {
      syncHandleState();
      if (!isDesktop()) {
        resetPosition();
      } else if (el.classList.contains('is-moved')) {
        const curLeft = parseFloat(el.style.left) || 0;
        const curTop = parseFloat(el.style.top) || 0;
        const clamped = clampPosition(curLeft, curTop);
        el.style.left = `${clamped.left}px`;
        el.style.top = `${clamped.top}px`;
      }
    });
  }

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
    document.querySelectorAll('.paper-piece[data-draggable]').forEach(initDraggablePiece);
    document.querySelectorAll('[data-tilt-card]').forEach(initTiltCard);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
