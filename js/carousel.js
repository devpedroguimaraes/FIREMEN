(() => {
  'use strict';

  const carousel = document.querySelector('[data-course-carousel]');
  if (!carousel) return;

  const viewport = carousel.querySelector('.course-carousel-viewport');
  const track = carousel.querySelector('.course-carousel-track');
  const cards = Array.from(track.querySelectorAll(':scope > .carousel-course-card'));
  const dotsArea = carousel.querySelector('.course-carousel-dots');
  const prev = carousel.querySelector('[data-carousel-prev]');
  const next = carousel.querySelector('[data-carousel-next]');
  if (!viewport || !dotsArea || !prev || !next || cards.length < 2) return;

  // Clonar os cursos garante espaco para chegar ao ultimo e passar ao primeiro
  // de maneira continua, mesmo quando tres cards aparecem lado a lado.
  const clones = cards.map((card) => {
    const clone = card.cloneNode(true);
    clone.dataset.carouselClone = 'true';
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelectorAll('img').forEach(img => { img.loading = 'lazy'; img.fetchPriority = 'low'; });
    clone.querySelectorAll('a, button, input, select, textarea, [tabindex]').forEach((element) => {
      element.setAttribute('tabindex', '-1');
    });
    track.appendChild(clone);
    return clone;
  });

  const allCards = [...cards, ...clones];
  const motionOff = window.matchMedia('(prefers-reduced-motion: reduce)');
  const INTERVAL_MS = 5500;
  const pauseButton = carousel.querySelector("[data-carousel-pause]");
  let paused = motionOff.matches;
  let interacting = false;
  let index = 0;
  let timer = null;
  let resetTimer = null;
  let scrollTimer = null;
  let wrapping = false;

  function cardLeft(position) {
    return allCards[position].offsetLeft - allCards[0].offsetLeft;
  }

  function updateDots() {
    Array.from(dotsArea.children).forEach((dot, i) => {
      const active = i === index;
      dot.classList.toggle('is-active', active);
      if (active) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  }

  function jumpTo(position) {
    const priorBehavior = viewport.style.scrollBehavior;
    const priorSnap = viewport.style.scrollSnapType;
    viewport.style.scrollBehavior = 'auto';
    viewport.style.scrollSnapType = 'none';
    viewport.scrollLeft = cardLeft(position);
    // Forca aplicar a posicao antes de reativar o scroll suave.
    void viewport.offsetWidth;
    viewport.style.scrollSnapType = priorSnap;
    viewport.style.scrollBehavior = priorBehavior;
  }

  function goTo(position) {
    clearTimeout(resetTimer);
    wrapping = false;
    const count = cards.length;
    const destination = position < 0 ? count - 1 : position >= count ? count : position;
    index = destination % count;
    updateDots();

    viewport.scrollTo({
      left: cardLeft(destination),
      behavior: motionOff.matches ? 'instant' : 'smooth'
    });

    if (destination === count) {
      wrapping = true;
      // Depois de exibir a copia do primeiro curso, reposiciona sem animacao.
      resetTimer = setTimeout(() => {
        jumpTo(0);
        wrapping = false;
      }, motionOff.matches ? 80 : 850);
    }
  }

  function startAuto() {
    if (timer !== null) clearInterval(timer);
    timer = null;
    if (document.hidden || paused || interacting || motionOff.matches) return;
    timer = setInterval(() => goTo(index + 1), INTERVAL_MS);
  }

  cards.forEach((card, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'carousel-dot';
    dot.setAttribute('aria-label', `Mostrar curso ${i + 1}: ${card.querySelector('h3')?.textContent.trim() || ''}`);
    dot.addEventListener('click', () => { goTo(i); startAuto(); });
    dotsArea.appendChild(dot);
  });

  prev.addEventListener('click', () => { goTo(index - 1); startAuto(); });
  next.addEventListener('click', () => { goTo(index + 1); startAuto(); });
  viewport.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') { event.preventDefault(); goTo(index + 1); startAuto(); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); goTo(index - 1); startAuto(); }
  });

  // Mantem os indicadores sincronizados quando alguem desliza no celular.
  viewport.addEventListener('scroll', () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      if (wrapping) return;
      const step = cardLeft(1) - cardLeft(0);
      if (step <= 0) return;
      const nearest = Math.round(viewport.scrollLeft / step);
      index = ((nearest % cards.length) + cards.length) % cards.length;
      updateDots();
      if (nearest >= cards.length) jumpTo(index);
    }, 180);
  }, { passive: true });

  function updatePause() {
    if (pauseButton) {
      pauseButton.textContent = paused ? 'Retomar' : 'Pausar';
      pauseButton.setAttribute('aria-pressed', String(paused));
      pauseButton.setAttribute('aria-label', paused ? 'Retomar carrossel' : 'Pausar carrossel');
      // A preferência do dispositivo por movimento reduzido é respeitada.
      pauseButton.disabled = motionOff.matches;
    }
  }
  if (pauseButton) pauseButton.addEventListener('click', () => { paused = !paused; updatePause(); startAuto(); });
  carousel.addEventListener('mouseenter', () => { interacting = true; startAuto(); });
  carousel.addEventListener('mouseleave', () => { interacting = carousel.contains(document.activeElement); startAuto(); });
  carousel.addEventListener('focusin', () => { interacting = true; startAuto(); });
  carousel.addEventListener('focusout', () => { setTimeout(() => { interacting = carousel.matches(':hover') || carousel.contains(document.activeElement); startAuto(); },0); });
  motionOff.addEventListener('change', () => { paused = motionOff.matches; updatePause(); startAuto(); });
  updatePause();
  document.addEventListener('visibilitychange', startAuto);
  window.addEventListener('resize', () => jumpTo(index));
  jumpTo(0);
  updateDots();
  startAuto();
})();
