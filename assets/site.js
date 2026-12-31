(() => {
  'use strict';

  const paths = {
    search: 'M17 17l5 5M19.5 10.7a8.8 8.8 0 1 1-17.6 0 8.8 8.8 0 0 1 17.6 0',
    copy: 'M9 8h10q2 0 2 2v10q0 2-2 2H9q-2 0-2-2V10q0-2 2-2ZM3 16V4q0-2 2-2h11',
    check: 'M3 12l6 6L21 6',
    open: 'M14 3.75h6.25V10m0-6.25-9.5 9.5M10 5.25H5.75a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V14',
    close: 'M5 5l14 14M5 19 19 5',
    expand: 'M9 4H4v5m11-5h5v5m0 6v5h-5M9 20H4v-5',
  };
  const channels = {
    mail: '<rect x="1" y="3.5" width="22" height="17" rx="3.5" fill="#03b85a"/><path d="m3.8 7 7 5.2a2 2 0 0 0 2.4 0l7-5.2" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/>',
    phone: '<path fill="#03b85a" d="M7.6 2.8 10 7.7a1.8 1.8 0 0 1-.5 2.2L7.9 11a13.4 13.4 0 0 0 5.2 5.2l1.2-1.6c.5-.7 1.4-.9 2.2-.5l4.8 2.3c1.8.9.3 5.7-2.7 5.7C11 22.1 1.9 13 1.9 5.4c0-3 4.8-4.5 5.7-2.6Z"/><path d="M14.4 2.9a8.2 8.2 0 0 1 6.7 6.7m-7-2.7a4.2 4.2 0 0 1 3 3" fill="none" stroke="#03b85a" stroke-width="2" stroke-linecap="round"/>',
    instagram: '<defs><linearGradient id="instagram-color" x1="12%" y1="100%" x2="88%" y2="0%"><stop stop-color="#ffb52c"/><stop offset=".38" stop-color="#fc344d"/><stop offset=".7" stop-color="#d70083"/><stop offset="1" stop-color="#7045d8"/></linearGradient></defs><rect x="1" y="1" width="22" height="22" rx="6" fill="url(#instagram-color)"/><g fill="none" stroke="#fff" stroke-width="1.8"><rect x="5" y="5" width="14" height="14" rx="4.2"/><circle cx="12" cy="12" r="3.4"/></g><circle cx="16.3" cy="7.8" r="1" fill="#fff"/>',
    github: '<path fill="#1d1e20" d="M12 .7a11.5 11.5 0 0 0-3.64 22.4c.58.1.8-.25.8-.56l-.02-2.15c-3.2.7-3.88-1.36-3.88-1.36-.53-1.32-1.29-1.67-1.29-1.67-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.04 1.76 2.7 1.25 3.37.95.1-.75.4-1.26.73-1.55-2.56-.3-5.25-1.28-5.25-5.7 0-1.25.45-2.28 1.2-3.09-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.75 0c2.2-1.5 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04a4.43 4.43 0 0 1 1.2 3.09c0 4.43-2.7 5.4-5.27 5.7.41.35.78 1.05.78 2.13l-.01 3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .7"/>',
    blog: '<rect x="1" y="1" width="22" height="22" rx="6" fill="#03c75a"/><path fill="#fff" fill-rule="evenodd" d="M7 5h3.4v4.4C18.4 5.9 20.5 19 12.7 19c-1 0-2-.4-2.5-1v.8H7Zm5.3 6.6a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4"/>',
  };
  function icon(id) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('icon');
    svg.innerHTML = channels[id] || '<path fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" d="' + paths[id] + '"/>';
    return svg;
  }
  document.querySelectorAll('[data-icon]').forEach(node => node.prepend(icon(node.dataset.icon)));

  const { email, phone, careers, lectures, mentoring, papers } = window.PORTFOLIO;
  const { awards, certifications, conferences, volunteering, events } = window.ACTIVITIES;
  const previewSize = 5;

  const tag = (items, kind) => items.map(item => ({ kind, ...item }));
  const groups = [
    { field: 'profile', name: '경력', items: careers },
    { field: 'projects', name: '프로젝트', items: window.PROJECTS },
    { field: 'teaching', name: '강의', items: lectures },
    { field: 'mentoring', name: '멘토링', items: mentoring.filter(item => item.kind !== '심사') },
    { field: 'judging', name: '심사', items: mentoring.filter(item => item.kind === '심사') },
    {
      field: 'research', name: '논문',
      items: [...tag(papers, '학술지'), ...tag(conferences, '학술대회')],
      kinds: { journal: '학술지', conference: '학술대회' }
    },
    { field: 'awards', name: '수상', items: awards },
    { field: 'certifications', name: '수료', items: certifications },
    { field: 'events', name: '행사', items: events },
    { field: 'volunteering', name: '봉사', items: volunteering }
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

  function record(item, group, suggestionUrl) {
    const { field } = group;
    const career = field === 'profile';
    const project = field === 'projects';
    const title = career ? item.org : item.title;
    const url = !suggestionUrl && (project ? item.links[0][1] : item.url);
    const heading = el('div', '', 'entry');
    const name = url ? link(title, url, 'title') : el('strong', title, 'title');
    if (project) name.translate = false;
    if (url) name.append(icon('open'));
    heading.append(name);
    const date = el('span', item.date, 'date');

    function appendDetail(parent, label) {
      if (!label && !item.note) return;
      const detail = el('p', label, 'detail');
      if (item.blogUrl && !suggestionUrl) {
        const sources = el('span', item.note, 'paper-sources');
        const blog = link('블로그 요약', item.blogUrl);
        blog.setAttribute('aria-label', title + ' 블로그 요약');
        blog.append(icon('open'));
        sources.append(' · ', blog);
        detail.append(sources);
      } else if (item.note) {
        detail.append(label ? ' · ' : '', item.note);
      }
      parent.append(detail);
    }

    // Suggestions and submitted results share the same content-first layout.
    if (suggestionUrl || group.search) {
      const row = suggestionUrl ? link('', suggestionUrl, 'result') : el('li', '', 'result');
      appendDetail(heading, career ? item.title : item.org);
      const meta = el('div', '', 'result-meta');
      meta.append(el('span', group.kinds ? group.name + ' · ' + item.kind : group.name, 'result-field'), date);
      row.append(heading, meta);
      return row;
    }

    const row = el('li', '', career ? 'career' : project ? 'project' : 'item');
    if (career) {
      const role = el('span', '', 'role');
      role.append(el('span', item.title, 'position'));
      if (item.note) role.append(el('span', item.note, 'detail'));
      heading.append(role);
    }
    row.append(heading, date);

    if (career) return row;
    appendDetail(row, project ? '' : item.org);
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
      if (!initial && !open && top < 70) {
        const target = Math.min(returnTop ?? innerHeight / 2, innerHeight - 64);
        window.scrollBy({ top: top - target, behavior: 'instant' });
      }
      toggle.setAttribute('aria-expanded', String(open));
      toggle.replaceChildren(open ? label : label + ' 보기');
      if (open) toggle.append(el('span', '접기'));
      if (open && !panel.childElementCount) {
        panel.append(...remaining.map(item => record(item, group)));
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
    const count = block.querySelector('.count');
    if (count) count.textContent = '총 ' + items.length + '건';
    const list = block.querySelector('ul');
    block.querySelector('.continuation')?.remove();
    const limited = preview && items.length > previewSize;
    const oldestFirst = field === 'profile';
    let visible = items;
    if (limited) visible = oldestFirst ? items.slice(-previewSize) : items.slice(0, previewSize);
    list.replaceChildren(...visible.map(item => record(item, group)));
    if (limited) {
      const remaining = oldestFirst ? items.slice(0, -previewSize) : items.slice(previewSize);
      disclosure(block, group, remaining, open);
    }
  }

  function section(group, preview, open = false) {
    const { field, items, name } = group;
    const block = el('section', '', 'section');
    block.dataset.category = field;
    if (group.search) {
      block.id = 'results-' + field;
      block.setAttribute('aria-label', name + ' ' + items.length + '건');
    } else {
      block.id = field === 'projects' ? 'work' : field;
      const top = el('div', '', 'section-top');
      top.append(el('h2', name, 'section-heading'));
      if (field !== 'profile') top.append(el('span', '', 'count'));
      block.append(top);
    }
    block.append(el('ul'));
    renderItems(block, group, preview, open);
    return block;
  }

  const nav = document.querySelector('.fields');
  for (const group of groups) {
    const anchor = link(group.name, '#' + group.field);
    anchor.dataset.field = group.field;
    nav.append(anchor);
  }

  function keywords(value) {
    const text = value.normalize('NFKC').toLowerCase();
    return text.replace(/[\s.·_()\-–]/g, '') || text;
  }

  function matches(item, group, query) {
    const data = [group.name, item.kind, item.title, item.org, item.note, item.date]
      .filter(Boolean).map(keywords).join(' ');
    return query.trim().split(/\s+/).every(word => data.includes(keywords(word)));
  }

  function searchHash(q, field, year, kind, item) {
    const params = new URLSearchParams({ q });
    if (field) params.set('field', field);
    if (year) params.set('year', year);
    if (kind) params.set('kind', kind);
    if (item !== undefined) params.set('item', item);
    return '#' + params;
  }

  function setupSearch() {
    const search = document.querySelector('.search');
    const input = search.querySelector('input');
    const suggestions = el('div', '', 'suggestions');
    suggestions.hidden = true;
    search.append(suggestions);
    function suggest() {
      const q = input.value.trim();
      suggestions.replaceChildren();
      suggestions.scrollTop = 0;
      let total = 0;
      if (q) {
        for (const group of groups) {
          const items = group.items.filter(item => matches(item, group, q));
          if (!items.length) continue;
          total += items.length;
          for (const item of items.slice(0, 3)) {
            const kind = group.kinds && Object.keys(group.kinds).find(key => group.kinds[key] === item.kind);
            const hash = searchHash(q, group.field, '', kind, group.items.indexOf(item));
            suggestions.append(record(item, group, hash));
          }
        }
        if (total) {
          suggestions.append(link('검색 결과 ' + total + '건 모두 보기', searchHash(q), 'all-results'));
        } else {
          suggestions.append(el('p', '일치하는 이력이 없습니다.'));
        }
      }
      suggestions.hidden = !q;
    }
    input.addEventListener('input', suggest);
    search.addEventListener('focusout', event => {
      if (!search.contains(event.relatedTarget)) suggestions.hidden = true;
    });
    search.addEventListener('submit', () => { suggestions.hidden = true; });
    search.addEventListener('keydown', event => {
      if (event.isComposing) return;
      if (suggestions.hidden && event.key === 'ArrowDown') suggest();
      if (suggestions.hidden) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        suggestions.hidden = true;
        input.focus();
      } else if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
        const entries = [input, ...suggestions.querySelectorAll('a')];
        const next = entries.indexOf(event.target) + (event.key === 'ArrowDown' ? 1 : -1);
        event.preventDefault();
        entries[(next + entries.length) % entries.length].focus();
      }
    });
  }

  window.resumeUI = { groups, el, link, icon, section, renderItems, matches, searchHash };
  setupSearch();
  const mail = link(email, 'mailto:' + email);
  const call = link(phone, 'tel:+82' + phone.replace(/\D/g, '').slice(1));
  mail.prepend(icon('mail'));
  call.prepend(icon('phone'));
  mail.setAttribute('aria-label', '이메일 ' + email);
  call.setAttribute('aria-label', '전화 ' + phone);
  const emailGroup = el('span', '', 'email');
  emailGroup.append(mail);
  document.getElementById('contact').append(emailGroup, call);
})();
