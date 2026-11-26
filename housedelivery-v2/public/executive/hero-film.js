(() => {
  const film = document.querySelector('#hero-film');
  const control = document.querySelector('#hero-film-control');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const compactScreen = matchMedia('(max-width: 700px)');
  const connection = navigator.connection;
  let inView = false;
  let manuallyPaused = false;
  let failed = false;

  function hideFilm() {
    film.removeAttribute('data-visible');
    control.hidden = true;
  }

  function updateControl() {
    control.textContent = film.paused ? 'Play film' : 'Pause film';
  }

  function playFilm() {
    const source = compactScreen.matches ? film.dataset.mobile : film.dataset.desktop;
    if (!film.hasAttribute('src')) film.src = source;
    film.muted = true;
    film.play().catch(() => {
      if (inView && !manuallyPaused && !reducedMotion.matches && !connection?.saveData) hideFilm();
    });
  }

  function syncPlayback() {
    if (reducedMotion.matches || connection?.saveData) {
      hideFilm();
      film.pause();
      if (film.hasAttribute('src')) {
        film.removeAttribute('src');
        film.load();
      }
      return;
    }
    if (!inView || manuallyPaused || failed) {
      film.pause();
      return;
    }
    playFilm();
  }

  film.addEventListener('playing', () => {
    film.setAttribute('data-visible', '');
    control.hidden = false;
    updateControl();
  });
  film.addEventListener('pause', updateControl);
  film.addEventListener('error', () => {
    if (!film.hasAttribute('src')) return;
    failed = true;
    hideFilm();
  });
  control.addEventListener('click', () => {
    manuallyPaused = !film.paused;
    syncPlayback();
  });
  reducedMotion.addEventListener('change', syncPlayback);
  connection?.addEventListener('change', syncPlayback);

  function observeHero() {
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPlayback();
    }, { threshold: 0.25 });
    observer.observe(document.querySelector('.hero'));
  }

  // Let the headline and still load before requesting motion media.
  if (document.readyState === 'complete') observeHero();
  else addEventListener('load', observeHero, { once: true });
})();
