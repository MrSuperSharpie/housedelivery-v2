(() => {
  'use strict';
  const root = document.documentElement;
  const chapters = [...document.querySelectorAll('.chapter')];
  const stageLinks = [...document.querySelectorAll('[data-stage]')];
  const parallel = document.querySelector('#parallel');
  const replay = document.querySelector('#replay');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  root.classList.add('enhanced');

  // 1. Scroll-spy to highlight the active stage in the sticky rail
  function setActiveStage(id) {
    stageLinks.forEach((link) => {
      if (link.dataset.stage === id) {
        link.setAttribute('aria-current', 'step');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  if ('IntersectionObserver' in window) {
    const stageObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            setActiveStage(entry.target.id);
          }
        });
      },
      { rootMargin: '-22% 0px -48% 0px', threshold: 0.05 }
    );

    chapters.forEach((chapter) => stageObserver.observe(chapter));
  } else {
    chapters.forEach((chapter) => chapter.classList.add('is-visible'));
  }

  // 2. Stage 03 Convergence Animation
  function playConvergence() {
    if (reduced.matches || !parallel) return;
    parallel.classList.remove('is-playing');
    void parallel.offsetWidth;
    parallel.classList.add('is-playing');
  }

  if (replay) {
    replay.addEventListener('click', playConvergence);
  }

  if ('IntersectionObserver' in window && parallel) {
    const parallelObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          playConvergence();
          parallelObserver.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    parallelObserver.observe(parallel.querySelector('.connection-scene') || parallel);
  }

  // 3. Interactive Scale Visualizer (1 to 500+ homes)
  const scaleButtons = [...document.querySelectorAll('[data-scale]')];
  function drawScale(count, announce = true) {
    const columns = Math.ceil(Math.sqrt(count * 1.7));
    const rows = Math.ceil(count / columns);
    const units = Array.from({ length: count }, (_, i) => {
      const x = (i % columns) * 25;
      const y = Math.floor(i / columns) * 26;
      return `<g transform="translate(${x} ${y})"><path d="M2 11L12 3L22 11V23H2Z" fill="#d3d6c8" stroke="#6d795e" stroke-width=".7"/><path d="M2 11H22M12 3V11M9 23V16H15V23" fill="none" stroke="#6d795e" stroke-width=".7"/></g>`;
    }).join('');

    const artEl = document.querySelector('#scale-art');
    const numEl = document.querySelector('#scale-number');
    const labelEl = document.querySelector('#scale-label');
    const statusEl = document.querySelector('#scale-status');

    if (artEl) {
      artEl.innerHTML = `<svg viewBox="0 0 ${columns * 25} ${rows * 26}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${units}</svg>`;
    }
    if (numEl) {
      numEl.textContent = count === 500 ? '500+' : String(count);
    }
    const label =
      count === 1
        ? 'home. A considered beginning.'
        : count < 100
          ? 'homes. A shared starting point.'
          : 'homes. A phased community rollout.';
    if (labelEl) {
      labelEl.textContent = label;
    }

    scaleButtons.forEach((button) =>
      button.setAttribute('aria-pressed', String(Number(button.dataset.scale) === count))
    );

    if (announce && statusEl) {
      statusEl.textContent = `${count === 500 ? '500 or more' : count} ${label}`;
    }
  }

  scaleButtons.forEach((button) =>
    button.addEventListener('click', () => drawScale(Number(button.dataset.scale)))
  );

  drawScale(20, false);
})();
