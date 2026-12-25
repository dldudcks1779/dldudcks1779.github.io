(() => {
  'use strict';
  const { groups, el, link } = window.resumeUI;
  const wide = matchMedia(document.getElementById('desktop-css').media);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const browse = document.getElementById('browse-years');
  const years = document.getElementById('years');
  const stacks = years.querySelector('.stacks');
  const story = years.querySelector('.year-story');
  const title = story.querySelector('h2');
  const note = story.querySelector('p');
  const more = story.querySelector('button');
  const records = document.getElementById('year-records');
  const close = records.querySelector('button');
  const list = records.querySelector('ol');

  const highlights = {
    2017: '경산에서 어르신들의 학습을 돕는 봉사에 참여했습니다.',
    2018: '어르신을 위한 스마트폰 교육을 도왔습니다.',
    2019: '모바일 뱅킹 화면 개선안으로 해커톤 대상을 받았습니다.',
    2020: '공공 WiFi로 길을 찾는 시스템을 연구했습니다.',
    2021: '네이버 프로그래머 인플루언서로 활동을 시작했습니다.',
    2022: '아롯과 생각을코딩하다에서 일을 시작했습니다.',
    2023: '학생들과 아두이노로 자율주행 RC카를 만들었습니다.',
    2024: '영상 속 사람의 행동을 인식하는 방법을 연구했습니다.',
    2025: '모두의연구소에서 강의를 시작했습니다.',
    2026: 'mind-pdf와 KOICA 평가 대시보드를 출시했습니다.'
  };
  // An ongoing role contributes one sheet in its start year, never one per year.
  const yearsByStart = new Map();
  for (const { items, field, name } of groups) {
    for (const item of items) {
      const year = item.date.slice(0, 4);
      if (!yearsByStart.has(year)) yearsByStart.set(year, []);
      yearsByStart.get(year).push({
        date: item.date, category: item.kind || name,
        org: field === 'profile' ? '' : item.org,
        label: field === 'profile' ? item.org + ' · ' + item.title : item.title,
        url: field === 'projects' ? item.links[0][1] : item.url
      });
    }
  }
  const data = [...yearsByStart].sort(([a], [b]) => a.localeCompare(b));
  if (!data.length) return;
  const max = Math.max(...data.map(([, items]) => items.length));
  const step = Math.min(6, 148 / max);
  const svg = (name, attrs) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    return node;
  };

  function drawStack(count) {
    const drawing = svg('svg', {
      viewBox: '0 0 48 190', preserveAspectRatio: 'none', 'aria-hidden': 'true'
    });
    for (let i = 0; i < count; i++) {
      const page = svg('g', { transform: 'translate(0 ' + (162 - i * step) + ')' });
      const sheet = svg('path', { d: 'M2 10 19 1 46 10 29 20Z' });
      const edge = svg('path', { d: 'M2 10 29 20V23L2 13Z' });
      const side = svg('path', { d: 'M29 20 46 10V13L29 23Z' });
      page.append(edge, side, sheet);
      drawing.append(page);
    }
    return drawing;
  }

  let current;
  let opener;
  let hover;
  const controls = data.map(([year, items], index) => {
    items.sort((a, b) => b.date.localeCompare(a.date));
    const button = el('button', '', 'stack');
    button.type = 'button';
    button.style.setProperty('--i', index);
    button.setAttribute('aria-label', year + '년 기록 ' + items.length + '건');
    button.setAttribute('aria-controls', records.id);
    button.setAttribute('aria-expanded', 'false');
    button.append(drawStack(items.length), el('span', year));
    // A short dwell avoids selecting every year crossed on the way to a link.
    button.onpointerenter = event => {
      if (event.pointerType === 'mouse' && records.hidden) {
        hover = setTimeout(() => preview(index), 60);
      }
    };
    button.onpointerleave = () => clearTimeout(hover);
    button.onfocus = () => { if (records.hidden) preview(index); };
    button.onclick = () => toggle(index, button);
    button.onkeydown = event => {
      const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: data.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      controls[(next + data.length) % data.length].focus();
    };
    return button;
  });
  stacks.style.setProperty('--columns', data.length);
  stacks.append(...controls);

  function showCount(index, expanded = false) {
    const [year, items] = data[index];
    more.textContent = '기록 ' + items.length + (expanded ? '건 접기' : '건 보기');
    more.setAttribute('aria-label', year + '년 ' + more.textContent);
  }
  function preview(index) {
    if (current === index) return;
    const [year, items] = data[index];
    const backwards = current > index;
    controls[current]?.classList.remove('active');
    controls[index].classList.add('active');
    title.textContent = year;
    note.textContent = highlights[year] || items[0].label;
    showCount(index);
    if (current !== undefined && !reduced.matches && title.animate) {
      for (const node of [title, note]) {
        node.getAnimations().forEach(animation => animation.cancel());
        node.animate([{ transform: 'translateY(' + (backwards ? -9 : 9) + 'px)', opacity: .15 },
          { transform: 'translateY(0)', opacity: 1 }], { duration: 230, easing: 'ease-out' });
      }
    }
    current = index;
  }

  function collapse() {
    records.hidden = true;
    controls[current].setAttribute('aria-expanded', 'false');
    more.setAttribute('aria-expanded', 'false');
    list.replaceChildren();
    showCount(current);
    opener.focus({ preventScroll: true });
    if (years.getBoundingClientRect().top < 0) years.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  function toggle(index, origin) {
    clearTimeout(hover);
    if (!records.hidden && current === index) return collapse();
    controls[current].setAttribute('aria-expanded', 'false');
    preview(index);
    opener = origin;
    const [year, items] = data[current];
    showCount(index, true);
    more.setAttribute('aria-expanded', 'true');
    controls[current].setAttribute('aria-expanded', 'true');
    records.querySelector('h3').textContent = year + '년 기록 ' + items.length + '건';
    list.replaceChildren(...items.map(({ date, category, label, url, org }) => {
      const row = el('li');
      const entry = el('div');
      entry.append(url ? link(label, url) : el('span', label));
      if (org) entry.append(el('span', org, 'year-org'));
      row.append(el('span', date, 'date'), el('span', category, 'year-kind'), entry);
      return row;
    }));
    records.hidden = false;
    if (records.getBoundingClientRect().top > innerHeight - 155) {
      years.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' });
    }
  }

  more.onclick = () => toggle(current, more);
  // Keep one close control in view as the year selector leaves the screen.
  const sticky = new IntersectionObserver(([entry]) => {
    records.classList.toggle('floating', entry.boundingClientRect.bottom <= 0 && !entry.isIntersecting);
  });
  sticky.observe(years.querySelector('.year-overview'));
  close.onclick = collapse;
  years.onkeydown = event => {
    if (event.key !== 'Escape') return;
    if (!records.hidden) collapse();
    else if (!wide.matches) {
      browse.click();
      browse.focus();
    }
  };
  function layout() {
    browse.hidden = wide.matches;
    years.hidden = !wide.matches && browse.getAttribute('aria-expanded') !== 'true';
  }
  browse.onclick = () => {
    if (!records.hidden) collapse();
    browse.setAttribute('aria-expanded', String(years.hidden));
    browse.textContent = years.hidden ? '연도별 보기 닫기' : '연도별 보기';
    layout();
    browse.focus({ preventScroll: true });
  };
  preview(data.length - 1);
  wide.addEventListener('change', layout);
  layout();
})();
