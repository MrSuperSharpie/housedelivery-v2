(() => {
  'use strict';

  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 1101px)');
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const range = (value, start, end) => clamp((value - start) / (end - start));
  const ease = (value) => 1 - Math.pow(1 - clamp(value), 3);
  const select = (selector) => document.querySelector(selector);
  const all = (selector) => [...document.querySelectorAll(selector)];
  const chapters = all('.chapter');
  const stageLinks = all('[data-stage]');
  const nav = select('.stage-nav');
  const journey = select('#journey');
  const progressBar = select('#journey-progress-bar');
  const sequence = select('.parallel-sequence');
  const stage = select('.parallel-stage');
  const splitPath = select('#split-path');
  const mergePath = select('#merge-path');
  const node = select('#convergence-node');
  const tracks = all('[data-track]');
  const cadPaths = all('[data-draw]');
  const cadLock = select('.cad-lock');
  const modules = all('[data-module]');
  const hero = select('.hero');
  const sections = [...new Set(all('main > section, .chapter'))];
  const bounds = new Map();
  let frame = 0;
  let needsMeasure = true;
  let viewportHeight = innerHeight;
  let railHeight = 66;
  let activeStage = '';

  const COMPARATOR_DATA = {
    advantage: {
      summary: '3 workstreams run simultaneously after Design Freeze',
      badgeText: 'Parallel Execution · Compressed On-Site Window',
      badgeClass: 'fast',
      tracks: [
        { label: '1. Design & Freeze', left: '0%', width: '24%', text: 'Lookbook + Fixed Lock', cls: 'gold' },
        { label: '2A. Canadian Steel', left: '24%', width: '36%', text: 'Automated Fab (Zero Waste)', cls: 'emerald' },
        { label: '2B. Partner Inclusions', left: '24%', width: '44%', text: '100% Labeled Kit-of-Parts', cls: 'slate' },
        { label: '2C. Site & Foundation', left: '24%', width: '36%', text: 'Permits + Cured Slab', cls: 'gold' },
        { label: '3. On-Site Assembly', left: '60%', width: '40%', text: '~7-Day Raise + Plug-and-Play Finish', cls: 'gold' }
      ],
      impacts: [
        {
          kicker: 'Job-Site Waste',
          headline: 'Near-Zero Scrap',
          detail: 'Precision-cut in automated factories—no 20-ft containers overflowing with ruined lumber or tile.',
          warn: false
        },
        {
          kicker: 'Neighborhood Impact',
          headline: '~7-Day Frame Raise',
          detail: 'Just-in-time drops compress months of noisy street staging and framing into days.',
          warn: false
        },
        {
          kicker: 'Budget & Scope',
          headline: 'Hard Design Freeze',
          detail: 'Drawings, finishes, and fixed pricing lock before production starts—eliminating change orders.',
          warn: false
        },
        {
          kicker: 'Local Workforce',
          headline: 'Community Ready',
          detail: '100% labeled components unlock Indigenous & local crew participation alongside licensed trades.',
          warn: false
        }
      ]
    },
    traditional: {
      summary: 'Every phase waits in line—multiplying delays and site waste',
      badgeText: 'Sequential Bottlenecks · Extended Disruption',
      badgeClass: 'slow',
      tracks: [
        { label: '1. Drawings & Bids', left: '0%', width: '22%', text: 'Open-Ended Specs', cls: 'lag' },
        { label: '2. Site & Foundation', left: '22%', width: '20%', text: 'Weather & Permit Waits', cls: 'lag' },
        { label: '3. Stick Framing', left: '42%', width: '24%', text: 'On-Site Cutting + Dumpsters', cls: 'lag' },
        { label: '4. Windows & Finishes', left: '66%', width: '22%', text: 'Supply & Trade Backlogs', cls: 'lag' },
        { label: '5. Rework & Handover', left: '88%', width: '12%', text: 'Change Orders', cls: 'lag' }
      ],
      impacts: [
        {
          kicker: 'Job-Site Waste',
          headline: 'Heavy Dumpster Waste',
          detail: 'Raw materials cut on site create overflowing waste bins, damaged stock, and haul-away fees.',
          warn: true
        },
        {
          kicker: 'Neighborhood Impact',
          headline: 'Months of Disruption',
          detail: 'Prolonged framing noise, staging congestion, and exposed open-air construction.',
          warn: true
        },
        {
          kicker: 'Budget & Scope',
          headline: 'Mid-Build Escalations',
          detail: 'Unresolved details lead to late substitutions, cost overruns, and schedule drift.',
          warn: true
        },
        {
          kicker: 'Local Workforce',
          headline: 'Severe Trade Bottlenecks',
          detail: 'Complex field fabrication depends entirely on scarce specialized framing crews.',
          warn: true
        }
      ]
    }
  };

  const comparator = select('#timeline-visual');
  const modeButtons = all('[data-mode].mode-btn');
  const timelineRows = all('.tl-row');
  const impactCards = all('.impact-item');
  const summary = select('#comparator-summary');
  const timelineBadge = select('.tl-badge');
  const timelineFinish = select('.tl-endpoint span');
  const impactAnimations = new Map();
  const parallelGeometry = [[0, 12], [12, 24], [12, 30], [12, 24], [36, 32]];
  let currentMode = 'advantage';

  function renderComparator(mode, animate = true) {
    const data = COMPARATOR_DATA[mode];
    if (!data || !comparator) return;
    if (animate && currentMode === mode) return;
    currentMode = mode;
    comparator.dataset.mode = mode;
    comparator.style.setProperty('--finish', mode === 'advantage' ? '68%' : '100%');
    modeButtons.forEach((button) => {
      const selected = button.dataset.mode === mode;
      button.setAttribute('aria-pressed', String(selected));
      button.classList.toggle('active', selected);
    });
    if (summary) summary.textContent = data.summary;
    if (timelineBadge) timelineBadge.textContent = data.badgeText;
    if (timelineFinish) timelineFinish.textContent = mode === 'advantage' ? 'Coordinated handover' : 'Sequential handover';
    timelineRows.forEach((row, index) => {
      const item = data.tracks[index];
      if (!item) return;
      row.querySelector('.tl-label').textContent = item.label;
      row.querySelector('.tl-detail').textContent = item.text;
      const bar = row.querySelector('.tl-bar');
      const geometry = parallelGeometry[index];
      bar.className = `tl-bar ${item.cls}`;
      bar.style.left = mode === 'advantage' ? `${geometry[0]}%` : item.left;
      bar.style.width = mode === 'advantage' ? `${geometry[1]}%` : item.width;
    });
    impactCards.forEach((card, index) => {
      const item = data.impacts[index];
      if (!item) return;
      impactAnimations.get(card)?.cancel();
      card.classList.toggle('warn', item.warn);
      card.querySelector('.impact-kicker').textContent = item.kicker;
      card.querySelector('.impact-headline').textContent = item.headline;
      card.querySelector('.impact-detail').textContent = item.detail;
      if (animate && !reduced.matches && typeof card.animate === 'function') {
        const animation = card.animate(
          [{ transform: 'translateY(12px)', opacity: .45 }, { transform: 'translateY(0)', opacity: 1 }],
          { duration: 650, delay: index * 45, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' }
        );
        impactAnimations.set(card, animation);
        animation.onfinish = () => impactAnimations.delete(card);
      }
    });
    needsMeasure = true;
    schedule();
  }

  modeButtons.forEach((button) => button.addEventListener('click', () => renderComparator(button.dataset.mode)));
  const modeSwitch = select('.mode-switch');
  if (modeSwitch) modeSwitch.hidden = false;
  renderComparator('advantage', false);

  const SCALE_NOTES = {
    1: {
      headline: 'home · Single infill, laneway, or pilot residence',
      desc: 'Validate permitting, neighborhood assembly speed, and build quality on a single lot before scaling.'
    },
    20: {
      headline: 'homes · Neighborhood pocket or phase one',
      desc: 'Ideal for municipal workforce housing, multi-lot infill, or initial First Nations community rollouts.'
    },
    50: {
      headline: 'homes · Multi-street community development',
      desc: 'Staggered factory releases keep site crews moving continuously with predictable monthly handovers.'
    },
    100: {
      headline: 'homes · Master-planned neighborhood rollout',
      desc: 'Dedicated production slots and sequenced logistics eliminate the supply bottlenecks of traditional builds.'
    },
    500: {
      headline: 'homes · Regional or multi-nation housing program',
      desc: 'Repeatable kit-of-parts manufacturing scales across multiple sites and jurisdictions simultaneously.'
    }
  };

  const scaleButtons = all('[data-scale]');
  const scaleArt = select('#scale-art');
  const scaleNumber = select('#scale-number');
  const scaleLabel = select('#scale-label');
  const scaleDescription = select('#scale-desc');
  const scaleStatus = select('#scale-status');

  function drawScale(count, announce = true) {
    const meta = SCALE_NOTES[count];
    if (!meta) return;
    const columns = Math.ceil(Math.sqrt(count * 1.85));
    const rows = Math.ceil(count / columns);
    const units = Array.from({ length: count }, (_, index) => {
      const x = (index % columns) * 25;
      const y = Math.floor(index / columns) * 26;
      return `<g transform="translate(${x} ${y})"><path d="M2 11L12 3L22 11V23H2Z" fill="#141518" stroke="#C5A467" stroke-width=".85"/><path d="M9 23V16H15V23" fill="none" stroke="#C5A467" stroke-width=".85"/></g>`;
    }).join('');
    if (scaleArt) scaleArt.innerHTML = `<svg viewBox="0 0 ${columns * 25} ${rows * 26}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${units}</svg>`;
    if (scaleNumber) scaleNumber.textContent = count === 500 ? '500+' : String(count);
    if (scaleLabel) scaleLabel.textContent = meta.headline;
    if (scaleDescription) scaleDescription.textContent = meta.desc;
    scaleButtons.forEach((button) => button.setAttribute('aria-pressed', String(Number(button.dataset.scale) === count)));
    if (announce && scaleStatus) scaleStatus.textContent = `${count === 500 ? '500 or more' : count} ${meta.headline}`;
    needsMeasure = true;
    schedule();
  }

  scaleButtons.forEach((button) => button.addEventListener('click', () => drawScale(Number(button.dataset.scale))));
  const scaleControls = select('.scale-controls');
  if (scaleControls) scaleControls.hidden = false;
  drawScale(20, false);

  function measure() {
    viewportHeight = innerHeight;
    const measuredRail = nav ? nav.getBoundingClientRect().height : 0;
    if (measuredRail !== railHeight) {
      railHeight = measuredRail;
      root.style.setProperty('--rail-height', `${railHeight}px`);
    }
    if (sequence && stage) {
      const fits = stage.getBoundingClientRect().height + railHeight + 8 <= viewportHeight;
      sequence.classList.toggle('is-pinned', desktop.matches && !reduced.matches && fits);
    }
    const y = scrollY;
    const elements = [...new Set([...sections, sequence, nav, stage].filter(Boolean))];
    elements.forEach((element) => {
      const rect = element.getBoundingClientRect();
      bounds.set(element, { top: rect.top + y, height: rect.height });
    });
    needsMeasure = false;
  }

  function progressFor(element, y) {
    const rect = bounds.get(element);
    if (!rect) return 0;
    return clamp((y + viewportHeight * .85 - rect.top) / Math.max(1, rect.height + viewportHeight * .15));
  }

  function setActiveStage(id) {
    if (activeStage === id) return;
    activeStage = id;
    stageLinks.forEach((link) => {
      if (link.dataset.stage === id) {
        link.setAttribute('aria-current', 'step');
        if (nav && nav.scrollWidth > nav.clientWidth && scrollY >= (bounds.get(journey)?.top ?? Infinity)) {
          nav.scrollTo({ left: Math.max(0, link.offsetLeft - (nav.clientWidth - link.clientWidth) / 2), behavior: 'instant' });
        }
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function renderFrame() {
    frame = 0;
    if (needsMeasure) measure();
    const y = scrollY;
    const still = reduced.matches;
    sections.forEach((section) => section.style.setProperty('--section-progress', progressFor(section, y).toFixed(4)));

    if (hero) hero.style.setProperty('--hero-shift', `${still ? 0 : progressFor(hero, y) * 40}px`);
    let current = chapters[0]?.id;
    chapters.forEach((chapter) => {
      if ((bounds.get(chapter)?.top ?? Infinity) <= y + railHeight + viewportHeight * .3) current = chapter.id;
    });
    if (current) setActiveStage(current);
    const journeyBounds = bounds.get(journey);
    if (journeyBounds && progressBar) {
      const progress = clamp((y + railHeight - journeyBounds.top) / Math.max(1, journeyBounds.height - viewportHeight + railHeight));
      progressBar.style.setProperty('--journey-progress', progress.toFixed(4));
    }

    const sequenceBounds = bounds.get(sequence);
    const stageBounds = bounds.get(stage);
    if (sequenceBounds && stageBounds) {
      const pinned = sequence.classList.contains('is-pinned');
      const progress = still ? 1 : pinned
        ? clamp((y + railHeight - sequenceBounds.top) / Math.max(1, sequenceBounds.height - stageBounds.height))
        : clamp((y + viewportHeight * .75 - sequenceBounds.top) / Math.max(1, sequenceBounds.height - viewportHeight * .1));
      sequence.style.setProperty('--sequence-progress', progress.toFixed(4));
      if (splitPath) splitPath.style.strokeDashoffset = (1 - range(progress, 0, .25)).toFixed(4);
      if (mergePath) mergePath.style.strokeDashoffset = (1 - range(progress, .75, 1)).toFixed(4);
      tracks.forEach((track, index) => {
        const start = .25 + index / 6;
        const illumination = still ? 1 : range(progress, start, start + 1 / 6);
        track.style.setProperty('--track-progress', illumination.toFixed(4));
        track.dataset.state = illumination >= 1 ? 'complete' : illumination > 0 ? 'active' : 'waiting';
      });
      if (node) {
        const pulse = range(progress, .9, 1);
        node.style.setProperty('--pulse-scale', (1 + pulse * 3).toFixed(4));
        node.style.setProperty('--pulse-opacity', still ? '0' : (Math.sin(pulse * Math.PI) * .8).toFixed(4));
      }
    }

    const engineering = chapters.find((chapter) => chapter.id === 'engineering');
    const drawing = still ? 1 : range(progressFor(engineering, y), .04, .64);
    cadPaths.forEach((path, index) => {
      path.style.strokeDashoffset = (1 - range(drawing, index * .16, .65 + index * .16)).toFixed(4);
    });
    if (cadLock) {
      const lock = still ? 1 : range(drawing, .78, 1);
      cadLock.style.opacity = (.32 + lock * .68).toFixed(4);
      cadLock.style.transform = `translateY(${(1 - lock) * 8}px)`;
    }
    const completion = chapters.find((chapter) => chapter.id === 'completion');
    const kit = still ? 1 : range(progressFor(completion, y), .02, .66);
    modules.forEach((module, index) => {
      const alignment = ease(range(kit, index * .16, .5 + index * .16));
      module.style.transform = `translate(${(1 - alignment) * (index % 2 ? 36 : -36)}px, ${(1 - alignment) * -54}px)`;
    });
  }

  // One event-driven animation frame owns all scroll reads and visual writes.
  function schedule() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(renderFrame);
  }
  function refresh() { needsMeasure = true; schedule(); }
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', refresh, { passive: true });
  addEventListener('load', refresh, { once: true });
  addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    } else refresh();
  });
  reduced.addEventListener('change', () => {
    impactAnimations.forEach((animation) => animation.cancel());
    impactAnimations.clear();
    refresh();
  });
  desktop.addEventListener('change', refresh);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(refresh);
    [...new Set([...sections, nav, stage].filter(Boolean))].forEach((element) => observer.observe(element));
  }
  if (document.fonts?.ready) document.fonts.ready.then(refresh);
  root.classList.add('enhanced');
  refresh();
})();
