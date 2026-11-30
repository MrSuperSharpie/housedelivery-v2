(() => {
  'use strict';
  const root = document.documentElement;
  const chapters = [...document.querySelectorAll('.chapter')];
  const stageLinks = [...document.querySelectorAll('[data-stage]')];
  const journey = document.querySelector('#journey');
  const progressBar = document.querySelector('#journey-progress-bar');
  const parallel = document.querySelector('#parallel');
  const splitPath = document.querySelector('#split-path');
  const mergePath = document.querySelector('#merge-path');
  const replay = document.querySelector('#replay');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  root.classList.add('enhanced');

  // 1. Interactive Comparator: House Delivery vs Traditional Construction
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

  function renderComparator(mode) {
    const data = COMPARATOR_DATA[mode];
    if (!data) return;

    document.querySelectorAll('.mode-btn').forEach((btn) => {
      const active = btn.dataset.mode === mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    const summaryEl = document.querySelector('#comparator-summary');
    if (summaryEl) summaryEl.textContent = data.summary;

    const tlEl = document.querySelector('#timeline-visual');
    if (tlEl) {
      tlEl.innerHTML = `
        <div class="tl-header">
          <span>Project Execution Rhythm</span>
          <span class="tl-badge ${data.badgeClass}">${data.badgeText}</span>
        </div>
        <div class="tl-tracks">
          ${data.tracks
            .map(
              (t) => `
            <div class="tl-row">
              <span class="tl-label">${t.label}</span>
              <div class="tl-bar-bg">
                <div class="tl-bar ${t.cls}" style="left:${t.left};width:${t.width}">${t.text}</div>
              </div>
            </div>`
            )
            .join('')}
        </div>
      `;
    }

    const impactEl = document.querySelector('#impact-grid');
    if (impactEl) {
      impactEl.innerHTML = data.impacts
        .map(
          (item) => `
          <div class="impact-item ${item.warn ? 'warn' : ''}">
            <div class="impact-kicker">${item.kicker}</div>
            <div class="impact-headline">${item.headline}</div>
            <p class="impact-detail">${item.detail}</p>
          </div>`
        )
        .join('');
    }
  }

  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => renderComparator(btn.dataset.mode));
  });
  renderComparator('advantage');

  // 2. Animated Impact Metrics
  function animateCounter(el) {
    const target = Number(el.dataset.count);
    if (reduced.matches || isNaN(target) || target === 0) {
      el.textContent = String(target);
      return;
    }
    const duration = 1100;
    const start = performance.now();
    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(eased * target));
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // 3. Scroll-Spy, Reveal & Blueprint Circuit Drawing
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
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            if (entry.target.classList.contains('chapter')) {
              setActiveStage(entry.target.id);
            }
            const counter = entry.target.querySelector('[data-count]');
            if (counter && !counter.dataset.animated) {
              counter.dataset.animated = 'true';
              animateCounter(counter);
            }
          }
        });
      },
      { rootMargin: '-15% 0px -25% 0px', threshold: 0.08 }
    );

    document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));
  } else {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
  }

  // Scroll-linked journey progress bar & Stage 03 circuit pulse
  let manualPulse = false;

  function updateScrollEffects() {
    if (journey && progressBar) {
      const rect = journey.getBoundingClientRect();
      const total = rect.height - window.innerHeight * 0.5;
      const scrolled = Math.min(Math.max(-rect.top + window.innerHeight * 0.25, 0), total);
      const pct = total > 0 ? (scrolled / total) * 100 : 0;
      progressBar.style.width = `${Math.min(100, Math.max(0, pct))}%`;
    }

    if (!reduced.matches && parallel && splitPath && mergePath && !manualPulse) {
      const pRect = parallel.getBoundingClientRect();
      const viewH = window.innerHeight;
      const start = viewH * 0.82;
      const end = viewH * 0.15;
      const raw = (start - pRect.top) / (start - end + pRect.height * 0.45);
      const progress = Math.min(1, Math.max(0, raw));

      const splitProgress = Math.min(1, progress * 2.2);
      const mergeProgress = Math.min(1, Math.max(0, (progress - 0.35) * 1.8));

      splitPath.style.strokeDashoffset = String(1 - splitProgress);
      mergePath.style.strokeDashoffset = String(1 - mergeProgress);
    }
  }

  window.addEventListener('scroll', updateScrollEffects, { passive: true });
  window.addEventListener('resize', updateScrollEffects);
  updateScrollEffects();

  if (replay && splitPath && mergePath) {
    replay.addEventListener('click', () => {
      if (reduced.matches) return;
      manualPulse = true;
      splitPath.style.transition = 'none';
      mergePath.style.transition = 'none';
      splitPath.style.strokeDashoffset = '1';
      mergePath.style.strokeDashoffset = '1';
      void splitPath.getBoundingClientRect();

      splitPath.style.transition = 'stroke-dashoffset 0.9s cubic-bezier(.22,1,.36,1)';
      splitPath.style.strokeDashoffset = '0';

      setTimeout(() => {
        mergePath.style.transition = 'stroke-dashoffset 1.1s cubic-bezier(.22,1,.36,1)';
        mergePath.style.strokeDashoffset = '0';
      }, 650);

      setTimeout(() => {
        splitPath.style.transition = '';
        mergePath.style.transition = '';
        manualPulse = false;
      }, 2100);
    });
  }

  // 4. Interactive Municipal & Community Scale Visualizer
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

  const scaleButtons = [...document.querySelectorAll('[data-scale]')];
  function drawScale(count, announce = true) {
    const columns = Math.ceil(Math.sqrt(count * 1.85));
    const rows = Math.ceil(count / columns);
    const units = Array.from({ length: count }, (_, i) => {
      const x = (i % columns) * 25;
      const y = Math.floor(i / columns) * 26;
      return `<g transform="translate(${x} ${y})"><path d="M2 11L12 3L22 11V23H2Z" fill="#141715" stroke="#D4B274" stroke-width=".85"/><path d="M9 23V16H15V23" fill="none" stroke="#D4B274" stroke-width=".85"/></g>`;
    }).join('');

    const artEl = document.querySelector('#scale-art');
    const numEl = document.querySelector('#scale-number');
    const labelEl = document.querySelector('#scale-label');
    const descEl = document.querySelector('#scale-desc');
    const statusEl = document.querySelector('#scale-status');
    const meta = SCALE_NOTES[count] || SCALE_NOTES[20];

    if (artEl) {
      artEl.innerHTML = `<svg viewBox="0 0 ${columns * 25} ${rows * 26}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${units}</svg>`;
    }
    if (numEl) numEl.textContent = count === 500 ? '500+' : String(count);
    if (labelEl) labelEl.textContent = meta.headline;
    if (descEl) descEl.textContent = meta.desc;

    scaleButtons.forEach((button) =>
      button.setAttribute('aria-pressed', String(Number(button.dataset.scale) === count))
    );

    if (announce && statusEl) {
      statusEl.textContent = `${count === 500 ? '500 or more' : count} ${meta.headline}`;
    }
  }

  scaleButtons.forEach((button) =>
    button.addEventListener('click', () => drawScale(Number(button.dataset.scale)))
  );

  drawScale(20, false);
})();