(() => {
  'use strict';
  const root = document.documentElement;
  const journey = document.querySelector('#journey');
  const chapters = [...document.querySelectorAll('.chapter')];
  const stageLinks = [...document.querySelectorAll('[data-stage]')];
  const streamButtons = [...document.querySelectorAll('[data-stream]')];
  const streamDetails = [...document.querySelectorAll('.stream-detail')];
  const previous = document.querySelector('#previous-stage');
  const next = document.querySelector('#next-stage');
  const parallel = document.querySelector('#parallel');
  const replay = document.querySelector('#replay');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stageStatus = document.querySelector('#journey-status');
  let selected = 2;

  function stopMotion() {
    parallel.classList.remove('is-playing', 'is-paused');
    replay.textContent = 'Replay coordination';
  }

  function playCoordination() {
    stopMotion();
    if (reduced.matches || document.hidden || selected !== 2) return;
    // Restart a finite, simultaneous sequence; never a simulated project clock.
    void parallel.offsetWidth;
    parallel.classList.add('is-playing');
    replay.textContent = 'Pause coordination';
  }

  parallel.querySelector('.progress-track>span').addEventListener('animationend', stopMotion);

  function selectStage(index, announce = true) {
    if (index < 0 || index >= chapters.length) return;
    selected = index;
    chapters.forEach((chapter, i) => { chapter.hidden = i !== index; });
    stageLinks.forEach((link, i) => {
      if (i === index) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
    previous.disabled = index === 0;
    next.textContent = index === 5 ? 'Explore again' : `Next: ${stageLinks[index + 1].textContent.trim().replace(/^\d+\s*/, '')}`;
    document.querySelector('#stage-position').textContent = `${String(index + 1).padStart(2, '0')} / 06`;
    if (announce) stageStatus.textContent = `Stage ${index + 1} of 6. ${chapters[index].querySelector('h3').textContent}`;
    stopMotion();
    if (index === 2 && announce) playCoordination();
  }

  function updateHash(id) {
    // Preserve the preview URL and any access query; only replace the fragment.
    history.replaceState(null, '', `${location.pathname}${location.search}#${id}`);
  }

  stageLinks.forEach((link, index) => link.addEventListener('click', event => {
    event.preventDefault();
    selectStage(index);
    updateHash(chapters[index].id);
  }));

  function advance(index) {
    selectStage(index);
    updateHash(chapters[index].id);
    // Return to a visible, persistent control when chapter lengths change.
    stageLinks[index].focus({ preventScroll: true });
    document.querySelector('.stage-nav').scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' });
  }
  previous.addEventListener('click', () => advance(selected - 1));
  next.addEventListener('click', () => advance(selected === 5 ? 0 : selected + 1));

  function selectStream(name, announce = true) {
    streamButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.stream === name)));
    streamDetails.forEach(detail => { detail.hidden = detail.id !== `${name}-detail`; });
    if (announce) {
      const detail = document.querySelector(`#${name}-detail`);
      stageStatus.textContent = `${detail.querySelector('.eyebrow').textContent}. ${detail.querySelector('h4').textContent}`;
      // On narrow screens the details follow three vertically stacked photos.
      if (matchMedia('(max-width: 600px)').matches) detail.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' });
    }
  }
  streamButtons.forEach(button => button.addEventListener('click', () => selectStream(button.dataset.stream)));
  replay.addEventListener('click', () => {
    if (!parallel.classList.contains('is-playing')) playCoordination();
    else {
      const paused = parallel.classList.toggle('is-paused');
      replay.textContent = paused ? 'Resume coordination' : 'Pause coordination';
    }
  });
  reduced.addEventListener('change', stopMotion);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopMotion(); });
  addEventListener('hashchange', () => {
    const index = chapters.findIndex(chapter => `#${chapter.id}` === location.hash);
    if (index !== -1) selectStage(index);
  });

  const scaleButtons = [...document.querySelectorAll('[data-scale]')];
  function drawScale(count, announce = true) {
    const columns = Math.ceil(Math.sqrt(count * 1.7));
    const rows = Math.ceil(count / columns);
    const units = Array.from({ length: count }, (_, i) => {
      const x = (i % columns) * 25;
      const y = Math.floor(i / columns) * 26;
      return `<g transform="translate(${x} ${y})"><path d="M2 11L12 3L22 11V23H2Z" fill="#d3d6c8" stroke="#6d795e" stroke-width=".7"/><path d="M2 11H22M12 3V11M9 23V16H15V23" fill="none" stroke="#6d795e" stroke-width=".7"/></g>`;
    }).join('');
    document.querySelector('#scale-art').innerHTML = `<svg viewBox="0 0 ${columns * 25} ${rows * 26}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${units}</svg>`;
    document.querySelector('#scale-number').textContent = count === 500 ? '500+' : String(count);
    const label = count === 1 ? 'home. A considered beginning.' : count < 100 ? 'homes. A shared starting point.' : 'homes. A phased ambition.';
    document.querySelector('#scale-label').textContent = label;
    scaleButtons.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.scale) === count)));
    if (announce) document.querySelector('#scale-status').textContent = `${count === 500 ? '500 or more' : count} ${label} Illustrative project scale.`;
  }
  scaleButtons.forEach(button => button.addEventListener('click', () => drawScale(Number(button.dataset.scale))));

  const initial = chapters.findIndex(chapter => `#${chapter.id}` === location.hash);
  selectStage(initial === -1 ? 2 : initial, false);
  selectStream('structure', false);
  drawScale(20, false);
  document.querySelector('.journey-controls').hidden = false;
  replay.hidden = false;
  root.classList.add('enhanced');

  // Motion starts only when its stage enters view and lasts less than four seconds.
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        playCoordination();
        observer.disconnect();
      }
    }, { threshold: 0.15 });
    observer.observe(parallel.querySelector('.stream-grid'));
  }
  // A directly linked stage remains visible after progressive enhancement.
  if (initial !== -1) requestAnimationFrame(() => journey.scrollIntoView({ behavior: 'instant' }));
})();
