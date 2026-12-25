(() => {
  'use strict';

  // Old shared bookmarks can include a retired query alongside valid filters.
  const pageUrl = new URL(location.href);
  if (pageUrl.searchParams.has('q') && pageUrl.protocol !== 'file:') {
    pageUrl.searchParams.delete('q');
    history.replaceState(history.state, '', pageUrl);
  }

  const { email, phone, careers, lectures, mentoring, papers } = window.PORTFOLIO;
  const { awards, certifications, conferences, volunteering, events } = window.ACTIVITIES;
  const previewSize = 5;

  const tag = (items, kind) => items.map(item => ({ kind, ...item }));
  const groups = [
    { field: 'profile', name: '경력', items: careers },
    { field: 'projects', name: '프로젝트', items: window.PROJECTS },
    {
      field: 'teaching', name: '강의·멘토링·심사',
      items: [...tag(lectures, '강의'), ...mentoring],
      kinds: { lecture: '강의', mentor: '멘토링', judge: '심사' }
    },
    {
      field: 'research', name: '논문',
      items: [...tag(papers, '학술지'), ...tag(conferences, '학술대회')],
      kinds: { journal: '학술지', conference: '학술대회' }
    },
    {
      field: 'awards', name: '수상·수료',
      items: [...tag(awards, '수상 및 선발'), ...tag(certifications, '교육 수료')],
      kinds: { award: '수상 및 선발', course: '교육 수료' }
    },
    {
      field: 'activities', name: '행사·봉사',
      items: [...tag(events, '행사 참여'), ...tag(volunteering, '봉사 활동')],
      kinds: { event: '행사 참여', volunteer: '봉사 활동' }
    }
  ];

  // Keep the source order for ties. The first year/month is the start of a range.
  function start(item) { return item.date.split(' ')[0]; }
  for (const group of groups) {
    const order = group.field === 'profile' ? 1 : -1;
    group.items = [...group.items].sort((a, b) => order * start(a).localeCompare(start(b)));
  }

  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function link(label, url, className) {
    const a = el('a', label, className);
    a.href = url;
    return a;
  }

  function record(item, field) {
    const career = field === 'profile';
    const project = field === 'projects';
    const row = el('li', '', career ? 'career' : project ? 'project' : 'item');
    const title = career ? item.org : item.title;
    const url = project ? item.links[0][1] : item.url;
    const heading = el('div', '', 'entry');
    const name = url ? link(title, url, 'title') : el('strong', title, 'title');
    if (project) name.translate = false;
    heading.append(name);
    if (career) {
      const role = el('span', '', 'role');
      role.append(el('span', item.title, 'position'));
      if (item.note) role.append(el('span', item.note, 'detail'));
      heading.append(role);
    }
    const date = el('span', item.date + (project ? ' 출시' : ''), 'date');
    row.append(heading, date);

    if (career) return row;
    const detail = project ? item.note : [
      field === 'teaching' && item.kind,
      item.org,
      item.role,
      item.note
    ].filter(Boolean).join(' · ');
    if (detail) row.append(el('p', detail, 'detail'));
    return row;
  }

  function disclosure(block, group, remaining, initiallyOpen) {
    const area = el('div', '', 'continuation');
    const toggle = el('button', '', 'more');
    const panel = el('ul', '', 'extra-records');
    const label = group.name + ' 전체 ' + group.items.length + '건';
    panel.id = block.id + '-extra';
    toggle.type = 'button';
    toggle.setAttribute('aria-controls', panel.id);
    area.append(toggle, panel);
    block.append(area);

    let motion;
    let returnTop;
    function setOpen(open, initial = false) {
      const top = initial ? 0 : area.getBoundingClientRect().top;
      const from = motion ? panel.getBoundingClientRect().height : null;
      motion?.cancel();
      motion = null;
      if (!initial && open) returnTop = top;
      // Restore the fifth record before folding a list that is many screens long.
      if (!initial && !open && top < 0) {
        const target = Math.min(returnTop ?? innerHeight / 2, innerHeight - 64);
        window.scrollBy({ top: top - target, behavior: 'instant' });
      }
      toggle.setAttribute('aria-expanded', String(open));
      toggle.replaceChildren(open ? label : label + ' 보기');
      if (open) toggle.append(el('span', '접기'));
      if (open && !panel.childElementCount) {
        panel.append(...remaining.map(item => record(item, group.field)));
      }
      panel.inert = !open;
      panel.hidden = false;
      function finish() {
        motion = null;
        panel.hidden = !open;
        if (!open) panel.replaceChildren();
      }

      const animate = !initial && panel.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (animate) {
        // Reveal only the visible distance, even for a category with dozens of rows.
        const height = Math.min(innerHeight, panel.scrollHeight);
        motion = panel.animate([
          { height: (from ?? (open ? 0 : height)) + 'px', opacity: open ? .45 : 1 },
          { height: (open ? height : 0) + 'px', opacity: open ? 1 : .45 }
        ], { duration: open ? 250 : 180, easing: 'cubic-bezier(.22,.7,.25,1)' });
        motion.onfinish = finish;
      } else {
        finish();
      }
      if (open && !initial) {
        // Leave room for the first new entry when the button was at the fold.
        const shift = top - innerHeight * .60;
        if (shift > 0) window.scrollBy({ top: shift, behavior: animate ? 'smooth' : 'instant' });
      }
    }
    toggle.onclick = () => setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    area.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || toggle.getAttribute('aria-expanded') !== 'true') return;
      toggle.focus({ preventScroll: true });
      setOpen(false);
    });
    setOpen(initiallyOpen, true);
  }

  function renderItems(block, group, preview, open = false) {
    const { field, items } = group;
    const list = block.querySelector('ul');
    block.querySelector('.continuation')?.remove();
    const limited = preview && items.length > previewSize;
    const oldestFirst = field === 'profile';
    let visible = items;
    if (limited) visible = oldestFirst ? items.slice(-previewSize) : items.slice(0, previewSize);
    list.replaceChildren(...visible.map(item => record(item, field)));
    if (limited) {
      const remaining = oldestFirst ? items.slice(0, -previewSize) : items.slice(previewSize);
      disclosure(block, group, remaining, open);
    }
  }

  function section(group, preview, open = false) {
    const { field, items, name } = group;
    const block = el('section', '', 'section');
    block.dataset.category = field;
    block.id = field === 'projects' ? 'work' : field;
    const title = el('h2', name, 'section-heading');
    if (!preview) title.append(el('span', items.length + '건', 'count'));
    block.append(title, el('ul'));
    renderItems(block, group, preview, open);
    return block;
  }

  window.resumeUI = { groups, el, link, section, renderItems };
  const resume = document.getElementById('resume');
  if (!resume) return;
  const mail = link(email, 'mailto:' + email);
  const call = link(phone, 'tel:+82' + phone.replace(/\D/g, '').slice(1));
  mail.setAttribute('aria-label', '이메일 ' + email);
  call.setAttribute('aria-label', '전화 ' + phone);
  document.getElementById('contact').append(mail, call);
  resume.append(...groups.map(group => section(group, true)));
})();
