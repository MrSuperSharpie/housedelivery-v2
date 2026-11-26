(() => {
  'use strict';
  document.documentElement.classList.add('enhanced');
  const phases = [
    {
      kicker: 'The shared starting point',
      title: 'One coordinated<br> design freeze.',
      description: 'Canadian architects and engineers coordinate drawings and specifications with manufacturing partners before production begins.',
      points: ['Canadian architecture and engineering', 'Manufacturing input before production', 'One coordinated set of drawings and specifications'],
    },
    {
      kicker: 'Three workstreams. Moving together.',
      title: 'While the site prepares,<br> manufacturing advances.',
      description: 'Canadian crews prepare the site while Canadian manufacturers fabricate the structure and international partners produce the inclusions.',
      points: ['Excavation, foundations, utilities and site readiness', 'Factory-prepared light-gauge steel or timber components', 'Automated production of windows, doors, cabinetry, flooring and fixtures'],
    },
    {
      kicker: 'Target structural erection · 7 days',
      title: 'Ready foundation.<br> Meet ready structure.',
      description: 'Precision-made components arrive on a prepared foundation. With less cutting and rework on site, crews can assemble the frame quickly and limit material waste.',
      points: ['Seven-day structural erection target for suitable designs', 'Qualified Canadian contractors assemble the frame', 'Envelope work follows to reach weather-tight completion'],
    },
    {
      kicker: 'Potential project completion · 4–6 months',
      title: 'The final details.<br> A new beginning.',
      description: 'Windows, doors, cabinetry, flooring and fixtures arrive in sequence. Canadian contractors and licensed trades install the components and complete the home.',
      points: ['Coordinated openings and envelope', 'Cabinetry, flooring and fixtures fitted by local trades', 'Timing depends on scope, approvals and construction conditions'],
    },
  ];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const section = document.querySelector('.delivery-section');
  const sticky = document.querySelector('.delivery-sticky');
  const model = document.querySelector('.model-stage');
  const points = document.querySelector('#stage-points');
  const stageStatus = document.querySelector('#stage-status');
  const buttons = [...document.querySelectorAll('[data-phase-button]')];
  const resume = document.querySelector('#resume-scroll');
  let active = -1;
  let manual = false;
  let scheduled = false;
  function phase(index) {
    if(index === active) return;
    active = index;
    model.dataset.phase = String(index);
    document.querySelector('#stage-kicker').textContent = phases[index].kicker;
    document.querySelector('#stage-title').innerHTML = phases[index].title;
    document.querySelector('#stage-description').textContent = phases[index].description;
    points.replaceChildren(...phases[index].points.map(text => {
      const item = document.createElement('li');
      item.textContent = text;
      return item;
    }));
    buttons.forEach((button,i) => button.setAttribute('aria-pressed', String(i === index)));
  }
  function syncScroll() {
    scheduled = false;
    if(manual || reduced.matches) return;
    const rect = section.getBoundingClientRect();
    const stickyTop = parseFloat(getComputedStyle(sticky).top) || 0;
    const travel = section.offsetHeight - sticky.offsetHeight;
    if (travel <= 0) return;
    const progress = Math.max(0, Math.min(1, (stickyTop - rect.top) / (travel + stickyTop)));
    phase(Math.min(3, Math.floor(progress * 4)));
  }
  function requestSync() { if(!scheduled){scheduled=true;requestAnimationFrame(syncScroll);} }
  buttons.forEach((button, i) => button.addEventListener('click', () => {
    manual = true;
    resume.hidden = reduced.matches || getComputedStyle(sticky).position !== 'sticky';
    phase(i);
    stageStatus.textContent = document.querySelector('#stage-title').innerText.replace(/\s+/g, ' ');
  }));
  resume.addEventListener('click', () => { manual=false;resume.hidden=true;syncScroll(); });
  addEventListener('scroll',requestSync,{passive:true});
  addEventListener('resize',requestSync,{passive:true});
  reduced.addEventListener('change',()=>{manual=false;resume.hidden=true;if(reduced.matches)phase(3);else syncScroll();});
  phase(reduced.matches ? 3 : 0);
  requestSync();

  const homes = document.querySelector('#community-homes');
  const ground = document.querySelector('#community-ground');
  const scaleButtons = [...document.querySelectorAll('[data-homes]')];
  function community(count) {
    const columns = Math.ceil(Math.sqrt(count * 1.3));
    const rows = Math.ceil(count / columns);
    const spacing = 85;
    const width = (columns + rows) * spacing + 120;
    const height = (columns + rows) * 38 + 130;
    const scale = Math.min(2.3, 1020 / width, 470 / height);
    const left = 600 - ((columns - rows) * spacing + 100) * scale / 2;
    const top = 245 - ((columns + rows - 2) * 38 + 85) * scale / 2;
    homes.setAttribute('transform', `translate(${left} ${top}) scale(${scale})`);
    const fragment = document.createDocumentFragment();
    for(let i=0;i<count;i++){
      const x = i % columns, y = Math.floor(i/columns);
      const unit = document.createElementNS('http://www.w3.org/2000/svg','use');
      unit.setAttribute('href','#community-home');
      unit.setAttribute('x',String((x-y)*spacing));
      unit.setAttribute('y',String((x+y)*38));
      unit.setAttribute('width','100');unit.setAttribute('height','85');
      unit.setAttribute('class','community-home');
      unit.style.setProperty('--delay', `${Math.min(x+y,12)*25}ms`);
      fragment.append(unit);
    }
    homes.replaceChildren(fragment);
    ground.innerHTML = `<path d="M${left} ${top+50*scale} l${columns*spacing*scale} ${columns*38*scale} l${-rows*spacing*scale} ${rows*38*scale} l${-columns*spacing*scale} ${-columns*38*scale}Z" fill="#e2e5d8" stroke="#c7cdb9" stroke-width="1"/>`;
    document.querySelector('#home-count').textContent = count === 500 ? '500+' : String(count);
    document.querySelector('#home-count-label').textContent = count === 1 ? 'home. A considered beginning.' : 'homes. One coordinated approach.';
    document.querySelector('#community-desc').textContent = `Illustrative scale study of ${count === 500 ? '500 or more' : count} ${count === 1 ? 'home' : 'homes'}. Not a proposed site plan; density, infrastructure and approvals are site-specific.`;
    scaleButtons.forEach(button => button.setAttribute('aria-pressed',String(Number(button.dataset.homes) === count)));
  }
  scaleButtons.forEach(button=>button.addEventListener('click',()=>community(Number(button.dataset.homes))));
  community(20);

  const share = document.querySelector('#share-button');
  const status = document.querySelector('#share-status');
  share.hidden = false;
  share.addEventListener('click', async () => {
    const url = new URL(location.pathname, location.origin);
    const data = {title:document.title,text:'A new perspective on housing delivery. Explore House Delivery’s coordinated approach.',url:url.href};
    try {
      if(navigator.share) { await navigator.share(data); status.textContent=''; }
      else if(navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(url.href); status.textContent='Experience link copied. Ready to share.'; }
      else { status.textContent=`Copy this link to share: ${url.href}`; }
    } catch(error) {
      if(error.name !== 'AbortError') status.textContent=`Copy this link to share: ${url.href}`;
    }
  });
  document.querySelector('#project-mailto').href = 'mailto:edavis@housedelivery.ca?subject=' + encodeURIComponent('House Delivery — Housing opportunity') + '&body=' + encodeURIComponent('Hi Edgar,\n\nI reviewed the House Delivery executive experience and would like to explore a housing opportunity.\n\nOrganization / community:\nProject location:\nApproximate number of homes:\nCurrent stage / target timing:\n\nBest regards,');
})();
