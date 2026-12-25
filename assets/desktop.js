(() => {
  'use strict';
  const { groups, el, link, section, renderItems } = window.resumeUI;
  const resume = document.getElementById('resume');
  const sidebar = document.querySelector('.profile');
  const gallery = document.getElementById('gallery');
  const wide = matchMedia(document.getElementById('desktop-css').media);

  function button(text, className) {
    const node = el('button', text, className);
    node.type = 'button';
    return node;
  }

  function choices(label) {
    const box = el('div', '', 'choices');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', label);
    return box;
  }

  function pressed(box, active) {
    for (const control of box.children) {
      control.setAttribute('aria-pressed', String(control === active));
    }
  }

  function addControls(block, controls) {
    const heading = block.querySelector('h2');
    const top = el('div', '', 'section-top');
    heading.before(top);
    controls.classList.add('section-controls');
    top.append(heading, controls);
  }

  // A section link stays active as long as its content is the one being read.
  function contents(signal) {
    const nav = el('nav', '', 'toc');
    nav.setAttribute('aria-label', '이력서 목차');
    const sections = [document.getElementById('years'), ...resume.children];
    const anchors = [link('연도별 활동', '#years'), ...groups.map((group, i) => {
      const anchor = link(group.name, '#' + sections[i + 1].id);
      const count = el('span', group.items.length);
      count.setAttribute('aria-hidden', 'true');
      anchor.append(count);
      return anchor;
    })];
    nav.append(...anchors);
    sidebar.append(nav);

    let current;
    let queued = false;
    function update() {
      queued = false;
      if (signal.aborted) return;
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const target = Math.min(window.innerHeight * .27, 210);
      const position = atEnd ? anchors.length - 1 :
        Math.max(0, sections.findLastIndex(s => s.getBoundingClientRect().top <= target));
      if (current === anchors[position]) return;
      current?.removeAttribute('aria-current');
      current = anchors[position];
      current.setAttribute('aria-current', 'location');
      nav.style.setProperty('--position', position);
    }
    function schedule() {
      if (!queued) requestAnimationFrame(update);
      queued = true;
    }
    const observer = new ResizeObserver(schedule);
    observer.observe(resume);
    observer.observe(sections[0]);
    signal.addEventListener('abort', () => {
      observer.disconnect();
      nav.remove();
    });
    window.addEventListener('scroll', schedule, { passive: true, signal });
    window.addEventListener('resize', schedule, { signal });
    update();
  }

  function copyAddress(signal) {
    if (!navigator.clipboard?.writeText) return;
    const contact = document.getElementById('contact');
    const copy = button('복사', 'copy');
    copy.setAttribute('aria-label', '이메일 주소 복사');
    const message = el('span', '', 'sr');
    message.setAttribute('role', 'status');
    contact.firstElementChild.after(copy, message);
    let timer;
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(window.PORTFOLIO.email);
        copy.textContent = '복사됨';
        message.textContent = '이메일 주소를 복사했습니다.';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(contact.firstElementChild);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        copy.textContent = '선택됨';
        message.textContent = '선택한 이메일 주소를 복사해 주세요.';
      }
      clearTimeout(timer);
      timer = setTimeout(() => { copy.textContent = '복사'; message.textContent = ''; }, 2200);
    };
    signal.addEventListener('abort', () => { clearTimeout(timer); copy.remove(); message.remove(); });
  }

  // Dates are inclusive. Use whole months so concurrent roles keep their real proportions.
  function timeline(block, group) {
    const current = new Date();
    const thisMonth = current.getFullYear() * 12 + current.getMonth();
    function month(date) {
      const [y, m] = date.split('.').map(Number);
      return y * 12 + m - 1;
    }
    const latest = Math.max(thisMonth, ...group.items.flatMap(job =>
      job.date.split(' – ').filter(value => value !== '현재').map(month)));
    const rows = [...block.querySelectorAll('li')];
    const jobs = group.items.slice(-rows.length).map((job, index) => {
      const [from, to] = job.date.split(' – ');
      const start = month(from);
      const end = to === '현재' ? latest : month(to || from);
      return { start, end, row: rows[index] };
    });
    if (!jobs.length) return;
    const first = Math.floor(jobs[0].start / 12);
    const last = Math.floor(Math.max(...jobs.map(job => job.end)) / 12);
    const years = last - first + 1;
    block.style.setProperty('--years', years);

    const modes = choices('경력 표시 방식');
    const chart = button('연표');
    const list = button('목록');
    chart.dataset.mode = 'timeline';
    list.dataset.mode = 'list';
    modes.append(list, chart);
    addControls(block, modes);

    const calendar = el('div', '', 'calendar');
    const axis = choices('해당 연도에 활동한 기관 강조');
    const reset = button('전체 기간', 'reset-year');
    const summary = el('span', '', 'year-summary');
    summary.setAttribute('role', 'status');
    calendar.append(reset, axis, summary);
    block.querySelector('ul').before(calendar);
    for (const { row, start, end } of jobs) {
      const track = el('div', '', 'period');
      track.setAttribute('aria-hidden', 'true');
      const bar = el('span');
      bar.style.left = (start - first * 12) / (years * 12) * 100 + '%';
      bar.style.width = (end + 1 - start) / (years * 12) * 100 + '%';
      track.append(bar);
      row.querySelector('.date').before(track);
    }

    let selected = null;
    function select(year) {
      selected = year;
      const active = year ? axis.querySelector('[data-year="' + year + '"]') : null;
      pressed(axis, active);
      reset.disabled = !active;
      reset.textContent = active ? '전체 기간 보기' : '연도별 경력';
      block.classList.toggle('has-year', !!active);
      block.style.setProperty('--slot', active ? year - first : 0);
      let matches = 0;
      for (const { start, end, row } of jobs) {
        const match = !year || (start < (year + 1) * 12 && end >= year * 12);
        row.classList.toggle('out-of-range', !match);
        if (match) matches++;
      }
      summary.textContent = year ? year + '년 활동 ' + matches + '곳' : '';
    }
    for (let year = first; year <= last; year++) {
      const choice = button(String(year));
      choice.dataset.year = year;
      choice.setAttribute('aria-label', year + '년 경력 강조');
      choice.onclick = () => select(year === selected ? null : year);
      axis.append(choice);
    }
    reset.onclick = () => select(null);
    select(null);
    function show(mode) {
      pressed(modes, mode);
      block.classList.toggle('timeline', mode === chart);
      if (mode === list) select(null);
    }
    chart.onclick = () => show(chart);
    list.onclick = () => show(list);
    show(list);
  }

  function categories(block, group) {
    const filters = choices(group.name + ' 구분');
    const items = block.querySelector('ul');
    items.setAttribute('aria-live', 'polite');
    for (const [id, label] of [['', '전체'], ...Object.entries(group.kinds)]) {
      const option = button(label);
      option.dataset.kind = id;
      option.setAttribute('aria-pressed', String(!id));
      option.onclick = () => {
        if (option.getAttribute('aria-pressed') === 'true') return;
        pressed(filters, option);
        block.classList.add('switching');
        const matches = id ? group.items.filter(item => item.kind === label) : group.items;
        renderItems(block, { ...group, name: id ? label : group.name, items: matches }, true);
      };
      filters.append(option);
    }
    addControls(block, filters);
  }

  function projectGallery(block, group, signal) {
    const tabs = gallery.querySelector('.choices');
    const visit = link('서비스 열기', group.items[0].links[0][1]);
    visit.target = '_blank';
    visit.rel = 'noopener noreferrer';
    gallery.querySelector('.close').before(visit);
    const screen = gallery.querySelector('.screen');
    const caption = gallery.querySelector('figcaption');
    let activeIndex;
    let project;
    function select(index) {
      const [file, , description] = project.screens[index];
      activeIndex = index;
      const shot = new Image(1440, 900);
      shot.src = 'assets/previews/' + file;
      shot.alt = project.title + ' ' + project.screens[index][1];
      screen.replaceChildren(shot);
      caption.textContent = description;
      pressed(tabs, tabs.children[index]);
    }
    function open(item, index) {
      project = item;
      gallery.querySelector('h2').textContent = item.title;
      visit.href = item.links[0][1];
      visit.setAttribute('aria-label', item.title + ' 서비스 열기 (새 창)');
      tabs.replaceChildren(...item.screens.map(([, label], i) => {
        const option = button(label);
        option.onclick = () => select(i);
        return option;
      }));
      select(index);
      gallery.showModal();
    }
    gallery.querySelector('.close').onclick = () => gallery.close();
    gallery.addEventListener('click', event => {
      if (event.target !== gallery) return;
      const rect = gallery.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) gallery.close();
    }, { signal });
    gallery.addEventListener('keydown', event => {
      const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!direction || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      const total = project.screens.length;
      select((activeIndex + direction + total) % total);
      if (tabs.contains(document.activeElement)) tabs.children[activeIndex].focus();
    }, { signal });
    signal.addEventListener('abort', () => {
      if (gallery.open) gallery.close();
      visit.remove();
      screen.replaceChildren();
      tabs.replaceChildren();
    });

    block.querySelectorAll('.project').forEach((row, i) => {
      const item = group.items[i];
      if (!item.screens?.length) return;
      const preview = button('', 'preview');
      preview.setAttribute('aria-label', item.title + ' 화면 크게 보기');
      preview.setAttribute('aria-haspopup', 'dialog');
      const switches = choices(item.title + ' 화면 선택');
      switches.classList.add('screens');
      let frame = 0;
      const shots = item.screens.map(([file, label], index) => {
        const image = new Image(1440, 900);
        image.alt = '';
        image.loading = 'lazy';
        image.src = 'assets/previews/' + file;
        preview.append(image);
        const option = button(label);
        option.onclick = () => show(index);
        switches.append(option);
        return image;
      });
      function show(index) {
        frame = index;
        shots.forEach((shot, i) => shot.classList.toggle('front', i === index));
        pressed(switches, switches.children[index]);
        preview.setAttribute('aria-label', item.title + ' ' + item.screens[index][1] + ' 화면 크게 보기');
      }
      preview.onpointermove = event => {
        if (event.pointerType !== 'mouse') return;
        const rect = preview.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const next = Math.floor(x * shots.length);
        if (shots[next] && next !== frame) show(next);
      };
      preview.onkeydown = event => {
        if (!['ArrowRight', 'ArrowLeft'].includes(event.key)) return;
        event.preventDefault();
        show((frame + shots.length + (event.key === 'ArrowRight' ? 1 : -1)) % shots.length);
      };
      preview.append(el('span', '화면 크게 보기'));
      preview.onclick = () => open(item, frame);
      show(0);
      row.querySelector('.date').after(preview, switches);
    });
  }

  let state;
  function layout() {
    if (state) {
      state.abort();
      state = null;
      const expanded = new Set([...resume.querySelectorAll('.more[aria-expanded="true"]')]
        .map(control => control.closest('section').dataset.category));
      resume.replaceChildren(...groups.map(group => section(group, true, expanded.has(group.field))));
    }
    if (!wide.matches) return;
    state = new AbortController();
    const { signal } = state;
    for (const [index, group] of groups.entries()) {
      const block = resume.children[index];
      if (group.field === 'profile') timeline(block, group);
      if (group.field === 'projects') projectGallery(block, group, signal);
      if (group.kinds) categories(block, group);
    }
    contents(signal);
    copyAddress(signal);
  }
  wide.addEventListener('change', layout);
  layout();
})();
