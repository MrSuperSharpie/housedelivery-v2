(() => {
  'use strict';

  const root = document.documentElement;
  const select = (selector) => document.querySelector(selector);
  const all = (selector) => [...document.querySelectorAll(selector)];
  const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
  const range = (value, start, end) => clamp((value - start) / (end - start));
  const lerp = (start, end, progress) => start + (end - start) * progress;
  const ease = (value) => 1 - Math.pow(1 - clamp(value), 3);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  (() => {
    const film = document.querySelector('#hero-video');
    const control = document.querySelector('#video-toggle');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const compactScreen = matchMedia('(max-width: 700px)');
    const connection = navigator.connection;
    if (compactScreen.matches) film.poster = film.dataset.posterMobile;
    let inView = false;
    let manuallyPaused = false;
    let failed = false;

    function hideFilm() {
      film.removeAttribute('data-visible');
      control.hidden = true;
      if (film.hasAttribute('src')) { film.removeAttribute('src'); film.load(); }
    }

    function updateControl() {
      control.textContent = film.paused ? 'Play video' : 'Pause video';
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

  const desktop = matchMedia('(min-width: 1101px)');
  const nav = select('.stage-nav');
  const stageLinks = all('[data-stage]');
  const chapters = all('.chapter');
  const journey = select('#journey');
  const journeyProgress = select('#journey-progress-bar');
  const hero = select('.hero');
  const engineering = select('#engineering');
  const completion = select('#completion');
  const cadPaths = all('[data-draw]');
  const stamp = select('.freeze-stamp');
  const kitParts = all('[data-module] svg');
  const closing = select('#conversation');
  const closingStrokes = all('[data-closing-draw]');
  const sections = all('main > section, .journey > section');
  const bounds = new Map();
  let frame = 0;
  let needsMeasure = true;
  let viewHeight = innerHeight;
  let railHeight = 64;
  let activeStage = '';

  const comparisonSequence = select('.comparison-sequence');
  const comparisonStage = select('.comparison-stage');
  const timeline = select('#timeline-visual');
  const bars = all('.timeline-bar');
  const modeButtons = all('.mode-switch [data-mode]');
  const followButton = select('#follow-scroll');
  const comparisonState = select('#comparison-state');
  const finishLabel = select('.timeline-finish span');
  const comparisonStatus = select('#comparison-status');
  const impactItems = all('#impact-grid strong');
  const impactAnimations = new Map();
  const sequential = [[0, 15], [39, 23], [62, 22], [15, 24], [84, 16]];
  const parallel = [[0, 14], [14, 28], [14, 34], [14, 28], [42, 27]];
  const comparisonCopy = {
    traditional: {
      headline: 'One at a time.',
      impacts: ['Every phase waits in line.', 'More cutting. More site waste.', 'Delays ripple through the build.'],
      description: 'Traditional construction: each phase waits for the previous phase. Illustrative sequence, not a project schedule.'
    },
    advantage: {
      headline: 'All at once.',
      impacts: ['Three tracks. One clock.', 'Precisely made. Ready to fit.', 'Less disruption. More possibility.'],
      description: 'House Delivery: three workstreams begin together after Design Freeze. Illustrative sequence, not a project schedule.'
    }
  };
  let manualMode = null;
  let renderedMode = 'advantage';
  let renderedMix = -1;

  function updateComparison(mix, automatic) {
    if (!timeline) return;
    const mode = mix >= .5 ? 'advantage' : 'traditional';
    timeline.classList.toggle('is-scrubbing', automatic);
    if (Math.abs(mix - renderedMix) > .0001) {
      bars.forEach((bar, index) => {
        bar.style.left = `${lerp(sequential[index][0], parallel[index][0], mix).toFixed(3)}%`;
        bar.style.width = `${lerp(sequential[index][1], parallel[index][1], mix).toFixed(3)}%`;
      });
      timeline.style.setProperty('--finish', `${lerp(100, 69, mix).toFixed(3)}%`);
      renderedMix = mix;
    }
    modeButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
    if (mode !== renderedMode) {
      const copy = comparisonCopy[mode];
      renderedMode = mode;
      if (comparisonState) comparisonState.textContent = copy.headline;
      if (finishLabel) finishLabel.textContent = mode === 'advantage' ? 'One coordinated handover' : 'Sequential handover';
      timeline.setAttribute('aria-label', copy.description);
      impactItems.forEach((item, index) => {
        impactAnimations.get(item)?.cancel();
        item.textContent = copy.impacts[index];
        if (!reduced.matches && typeof item.animate === 'function') {
          const animation = item.animate(
            [{ transform: 'translateY(6px)', opacity: .6 }, { transform: 'translateY(0)', opacity: 1 }],
            { duration: 450, delay: index * 40, easing: 'cubic-bezier(.16,1,.3,1)' }
          );
          impactAnimations.set(item, animation);
          animation.onfinish = () => impactAnimations.delete(item);
        }
      });
    }
  }

  modeButtons.forEach((button) => button.addEventListener('click', () => {
    manualMode = button.dataset.mode;
    if (followButton) followButton.hidden = reduced.matches;
    if (comparisonStatus) comparisonStatus.textContent = `${button.textContent}. ${comparisonCopy[manualMode].impacts.join(' ')}`;
    schedule();
  }));
  followButton?.addEventListener('click', () => {
    manualMode = null;
    followButton.hidden = true;
    if (comparisonStatus) comparisonStatus.textContent = 'The comparison now follows your progress through the story.';
    schedule();
  });
  const modeSwitch = select('.mode-switch');
  if (modeSwitch) modeSwitch.hidden = false;

  const engineSequence = select('.parallel-sequence');
  const engineStage = select('.parallel-stage');
  const splitPath = select('#split-path');
  const mergePath = select('#merge-path');
  const clockPath = select('#clock-progress');
  const convergence = select('#convergence-node');
  const enginePhase = select('#engine-phase');
  const engineTracks = all('[data-track]');
  let phaseLabel = '';

  const scaleNotes = {
    1: { headline: 'One home. A considered beginning.', description: 'A pilot infill or laneway residence to validate the process, align local teams, and establish a shared starting point.' },
    20: { headline: 'A neighbourhood begins.', description: 'A considered first phase for community housing, workforce homes, or a coordinated infill program.' },
    50: { headline: 'Momentum, across a community.', description: 'Sequenced releases support a larger development, with production and local site teams working to the same plan.' },
    100: { headline: 'A shared vision, at scale.', description: 'A phased neighbourhood rollout coordinates infrastructure, factory production, and local construction capacity.' },
    500: { headline: 'A regional housing ambition.', description: 'The same integrated assembly system system scales across multiple sites and jurisdictions, with delivery tailored to each community.' }
  };
  const scaleButtons = all('[data-scale]');
  const scaleArt = select('#scale-art');
  const scaleNumber = select('#scale-number');
  const scaleUnit = select('#scale-unit');
  const scaleLabel = select('#scale-label');
  const scaleDescription = select('#scale-desc');
  const scaleStatus = select('#scale-status');

  function scaleSvg(count) {
    const columns = Math.ceil(Math.sqrt(count * 1.2));
    const points = Array.from({ length: count }, (_, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      const u = col + Math.floor(col / 5) * .6;
      const v = row + Math.floor(row / 5) * .6;
      return { x: (u - v) * 26, y: (u + v) * 14 };
    });
    const minX = Math.min(...points.map((p) => p.x)) - 32;
    const maxX = Math.max(...points.map((p) => p.x)) + 32;
    const maxY = Math.max(...points.map((p) => p.y)) + 38;
    const units = points.map((p) => `<g class="home-unit" transform="translate(${p.x} ${p.y})"><use href="#community-home"/></g>`).join('');
    return `<svg viewBox="${minX} -38 ${maxX - minX} ${maxY + 38}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><g id="community-home" stroke="#6d6e62" stroke-width=".55" stroke-linejoin="round"><path d="M-23 9L0-3L23 9L0 21Z" fill="#d5cebe" stroke-opacity=".35"/><path d="M-12-4L0 2V17L-12 11Z" fill="#d4d0c4"/><path d="M0 2L16-6V9L0 17Z" fill="#aea88f"/><path d="M-12-4L4-12L16-6L0 2Z" fill="#222827" stroke="#222827"/><path d="M3 5L7 3V10L3 12Z" fill="#c5a467" stroke="none"/><path d="M10 2L13 .5V5L10 6.5ZM-9 0L-4 2.5V6L-9 3.5Z" fill="#f4f1ea" stroke="none"/></g></defs>${units}</svg>`;
  }

  function drawScale(count, announce = true) {
    const data = scaleNotes[count];
    if (!data) return;
    if (scaleArt) scaleArt.innerHTML = scaleSvg(count);
    if (scaleNumber) scaleNumber.textContent = count === 500 ? '500+' : String(count);
    if (scaleUnit) scaleUnit.textContent = count === 1 ? 'home' : 'homes';
    if (scaleLabel) scaleLabel.textContent = data.headline;
    if (scaleDescription) scaleDescription.textContent = data.description;
    scaleButtons.forEach((button) => button.setAttribute('aria-pressed', String(Number(button.dataset.scale) === count)));
    if (announce && scaleStatus) scaleStatus.textContent = `${count === 500 ? '500 or more' : count} ${count === 1 ? 'home' : 'homes'}. ${data.headline} ${data.description}`;
    refresh();
  }
  scaleButtons.forEach((button) => button.addEventListener('click', () => drawScale(Number(button.dataset.scale))));
  const scaleControls = select('.scale-controls');
  if (scaleControls) scaleControls.hidden = false;
  drawScale(20, false);

  function measure() {
    viewHeight = innerHeight;
    const measuredRail = nav?.getBoundingClientRect().height ?? 0;
    if (measuredRail !== railHeight) {
      railHeight = measuredRail;
      root.style.setProperty('--rail', `${railHeight}px`);
    }
    [[comparisonSequence, comparisonStage, 0], [engineSequence, engineStage, railHeight]].forEach(([wrapper, inner, inset]) => {
      if (!wrapper || !inner) return;
      const fits = inner.getBoundingClientRect().height + inset + 8 <= viewHeight;
      wrapper.classList.toggle('is-pinned', desktop.matches && !reduced.matches && fits);
    });
    const y = scrollY;
    [...new Set([...sections, journey, comparisonSequence, comparisonStage, engineSequence, engineStage].filter(Boolean))].forEach((element) => {
      const rect = element.getBoundingClientRect();
      bounds.set(element, { top: rect.top + y, height: rect.height });
    });
    needsMeasure = false;
  }

  function sectionProgress(element, y) {
    const rect = bounds.get(element);
    if (!rect) return 0;
    return clamp((y + viewHeight * .85 - rect.top) / Math.max(1, rect.height + viewHeight * .15));
  }

  function sequenceProgress(wrapper, inner, inset, y) {
    const box = bounds.get(wrapper);
    const stageBox = bounds.get(inner);
    if (!box || !stageBox) return 0;
    if (wrapper.classList.contains('is-pinned')) return clamp((y + inset - box.top) / Math.max(1, box.height - stageBox.height));
    return clamp((y + viewHeight * .7 - box.top) / Math.max(1, box.height - viewHeight * .15));
  }

  function setStage(id) {
    if (id === activeStage) return;
    activeStage = id;
    stageLinks.forEach((link) => {
      if (link.dataset.stage === id) {
        link.setAttribute('aria-current', 'step');
        if (nav && nav.scrollWidth > nav.clientWidth && scrollY >= (bounds.get(journey)?.top ?? Infinity)) {
          nav.scrollTo({ left: Math.max(0, link.offsetLeft - (nav.clientWidth - link.clientWidth) / 2), behavior: 'instant' });
        }
      } else link.removeAttribute('aria-current');
    });
  }

  function render() {
    frame = 0;
    if (needsMeasure) measure();
    const y = scrollY;
    const still = reduced.matches;
    const comparisonProgress = sequenceProgress(comparisonSequence, comparisonStage, 0, y);
    const mix = manualMode ? Number(manualMode === 'advantage') : still ? 1 : ease(range(comparisonProgress, .2, .8));
    updateComparison(mix, manualMode === null);

    if (hero) hero.style.setProperty('--hero-shift', `${still ? 0 : clamp(y / Math.max(1, bounds.get(hero)?.height ?? 1)) * 34}px`);
    let current = chapters[0]?.id;
    chapters.forEach((chapter) => { if ((bounds.get(chapter)?.top ?? Infinity) <= y + railHeight + viewHeight * .25) current = chapter.id; });
    if (current) setStage(current);
    const journeyBox = bounds.get(journey);
    if (journeyProgress && journeyBox) journeyProgress.style.setProperty('--progress', clamp((y + railHeight - journeyBox.top) / Math.max(1, journeyBox.height - viewHeight + railHeight)).toFixed(4));

    const drawing = still ? 1 : range(sectionProgress(engineering, y), .04, .64);
    cadPaths.forEach((path, index) => path.style.strokeDashoffset = (1 - range(drawing, index * .16, .65 + index * .16)).toFixed(4));
    if (stamp) {
      const locked = still ? 1 : range(drawing, .76, 1);
      stamp.style.opacity = (.4 + locked * .6).toFixed(4);
      stamp.style.transform = `translateY(${(1 - locked) * 8}px)`;
    }

    const engine = still ? 1 : sequenceProgress(engineSequence, engineStage, railHeight, y);
    if (engineSequence) engineSequence.style.setProperty('--sequence-progress', engine.toFixed(4));
    if (splitPath) splitPath.style.strokeDashoffset = (1 - range(engine, 0, .18)).toFixed(4);
    if (mergePath) mergePath.style.strokeDashoffset = (1 - range(engine, .78, 1)).toFixed(4);
    if (clockPath) clockPath.style.strokeDashoffset = (1 - engine).toFixed(4);
    const work = still ? 1 : range(engine, .18, .78);
    engineTracks.forEach((track) => {
      track.style.setProperty('--work-progress', work.toFixed(4));
      track.style.setProperty('--scan-opacity', still ? '0' : (Math.sin(work * Math.PI) * .8).toFixed(4));
      track.dataset.state = work >= 1 ? 'ready' : work > 0 ? 'active' : 'waiting';
    });
    const nextPhase = engine >= .98 ? 'Synchronized delivery' : engine >= .78 ? 'Converging on site' : engine >= .18 ? 'Three tracks in motion' : 'Release the work';
    if (enginePhase && nextPhase !== phaseLabel) { enginePhase.textContent = nextPhase; phaseLabel = nextPhase; }
    if (convergence) {
      const pulse = range(engine, .9, 1);
      convergence.style.setProperty('--pulse-opacity', still ? '0' : (Math.sin(pulse * Math.PI) * .85).toFixed(4));
      convergence.style.setProperty('--pulse-scale', (1 + pulse * 3).toFixed(4));
    }
    const closingProgress = still ? 1 : range(sectionProgress(closing, y), .03, .58);
    closingStrokes.forEach((path, index) => {
      const traced = ease(range(closingProgress, index * .12, .7 + index * .12));
      path.style.setProperty('--closing-offset', (1 - traced).toFixed(4));
    });
    if (closing) closing.style.setProperty('--closing-glow', (.12 + closingProgress * .26).toFixed(4));

    const kit = still ? 1 : range(sectionProgress(completion, y), .08, .65);
    kitParts.forEach((part, index) => {
      const aligned = ease(range(kit, index * .12, .6 + index * .12));
      part.style.transform = `translateY(${(1 - aligned) * -42}px)`;
    });
  }

  // All scroll-linked reads and writes share one event-driven animation frame.
  function schedule() { if (!frame && !document.hidden) frame = requestAnimationFrame(render); }
  function refresh() { needsMeasure = true; schedule(); }
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', refresh, { passive: true });
  addEventListener('load', refresh, { once: true });
  addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (frame) cancelAnimationFrame(frame); frame = 0; }
    else refresh();
  });
  reduced.addEventListener('change', () => {
    impactAnimations.forEach((animation) => animation.cancel());
    impactAnimations.clear();
    if (followButton) followButton.hidden = reduced.matches || manualMode === null;
    refresh();
  });
  desktop.addEventListener('change', refresh);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(refresh);
    [...new Set([...sections, nav, comparisonStage, engineStage].filter(Boolean))].forEach((element) => observer.observe(element));
  }
  document.fonts?.ready.then(refresh);
  root.classList.add('enhanced');
  refresh();
})();
