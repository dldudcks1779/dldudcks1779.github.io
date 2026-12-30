(() => {
  'use strict';
  const { groups, el, link, icon, section, renderItems, matches, searchHash } = window.resumeUI;
  const resume = document.getElementById('resume');
  const gallery = document.getElementById('gallery');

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

  function setupViews() {
    const nav = document.querySelector('.fields');
    const anchors = [...nav.querySelectorAll('a')];
    const blocks = new Map();
    const form = document.querySelector('.search');
    const input = form.querySelector('input');
    const suggestions = form.querySelector('.suggestions');
    const toolbar = document.querySelector('.toolbar');
    const status = document.getElementById('status');
    const category = document.getElementById('field');
    const year = document.getElementById('year');
    const kind = document.getElementById('activity');
    for (const group of groups) category.add(new Option(group.name, group.field));
    const years = new Set(groups.flatMap(group => group.items.flatMap(item => item.date.match(/20\d\d/g))));
    for (const value of [...years].sort().reverse()) year.add(new Option(value + '년', value));
    let current = groups[0].field;
    let query = '';

    function paperSection(group) {
      const itemsFor = label => group.items.filter(item => item.kind === label);
      const block = section({ ...group, items: itemsFor(group.kinds.journal) }, false);
      const controls = choices(group.name + ' 구분');
      for (const [id, label] of Object.entries(group.kinds)) {
        const option = button(label);
        option.dataset.kind = id;
        option.setAttribute('aria-pressed', String(id === 'journal'));
        option.onclick = () => {
          pressed(controls, option);
          const items = itemsFor(label);
          block.querySelector('.count').textContent = items.length;
          renderItems(block, { ...group, items }, false);
        };
        controls.append(option);
      }
      addControls(block, controls);
      return block;
    }

    function categorySection(group) {
      // Only the paper list starts fresh each time the category opens.
      if (group.kinds) return paperSection(group);
      if (!blocks.has(group.field)) {
        const block = section(group, false);
        if (group.field === 'projects') projectGallery(block, group);
        blocks.set(group.field, block);
      }
      return blocks.get(group.field);
    }

    function updateTabs(active) {
      for (const anchor of anchors) {
        const field = anchor.dataset.field;
        if (field === active) anchor.setAttribute('aria-current', 'page');
        else anchor.removeAttribute('aria-current');
      }
    }

    function display(field) {
      const selected = groups.find(group => group.field === field) || groups[0];
      current = selected.field;
      query = input.value = '';
      toolbar.hidden = true;
      nav.hidden = false;
      updateTabs(current);
      resume.replaceChildren(categorySection(selected));
    }

    function inYear(date) {
      if (!year.value) return true;
      const [start, end = start] = date.split(' – ');
      const last = end === '현재' ? new Date().getFullYear() : Number(end.slice(0, 4));
      return Number(start.slice(0, 4)) <= Number(year.value) && Number(year.value) <= last;
    }

    function makeRoomForResults() {
      const { top, bottom } = form.getBoundingClientRect();
      if (top > 12 && bottom + 180 > (window.visualViewport?.height ?? innerHeight)) {
        window.scrollBy({ top: top - 12, behavior: 'instant' });
      }
    }

    function showResults(params) {
      nav.hidden = true;
      toolbar.hidden = false;
      input.value = query;
      const scope = groups.find(group => group.field === params.get('field'));
      category.value = scope?.field || '';
      year.value = years.has(params.get('year')) ? params.get('year') : '';
      kind.hidden = !scope?.kinds;
      kind.replaceChildren();
      for (const [id, label] of Object.entries(scope?.kinds || {})) {
        kind.add(new Option(label, id, false, id === params.get('kind')));
      }
      const results = document.createDocumentFragment();
      let total = 0;
      for (const group of scope ? [scope] : groups) {
        let items = group.items.filter(item => inYear(item.date) && matches(item, group, query));
        if (scope?.kinds) {
          if (!params.has('kind') && !items.some(item => item.kind === scope.kinds.journal)) {
            kind.value = 'conference';
          }
          items = items.filter(item => item.kind === scope.kinds[kind.value]);
        }
        if (!items.length) continue;
        // Pin the chosen suggestion only while viewing that specific search link.
        if (scope && params.has('item')) {
          const index = items.indexOf(scope.items[params.get('item')]);
          if (index > 0) items.unshift(...items.splice(index, 1));
        }
        total += items.length;
        results.append(section({ ...group, items, search: true }, !scope));
      }
      status.textContent = '“' + query + '” 검색 결과 ' + total + '건';
      resume.replaceChildren(results);
      makeRoomForResults();
    }

    function readHash() {
      suggestions.hidden = true;
      const hash = location.hash.slice(1);
      if (hash === 'main') return;
      const params = new URLSearchParams(hash);
      query = (params.get('q') || '').trim().slice(0, input.maxLength);
      if (query) return showResults(params);
      if (hash === 'work') return display('projects');
      if (hash === 'activities') return display('events');
      display(hash);
    }

    function navigate(hash) {
      const main = document.getElementById('main');
      const scrolled = main.getBoundingClientRect().top < nav.offsetHeight;
      if (hash !== location.hash) history.pushState(null, '', hash);
      readHash();
      if (scrolled) main.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    for (const container of [nav, suggestions]) {
      container.addEventListener('click', event => {
        const anchor = event.target.closest('a');
        if (!anchor || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
        event.preventDefault();
        navigate(anchor.hash);
      });
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      const term = input.value.trim();
      if (!term && !query) {
        input.focus();
        return;
      }
      if (term) input.blur();
      navigate(term ? searchHash(term) : '#' + current);
    });
    input.addEventListener('input', () => {
      if (!input.value && query) navigate('#' + current);
      if (!suggestions.hidden) makeRoomForResults();
    });
    for (const filter of [category, year, kind]) {
      filter.addEventListener('change', () => {
        navigate(searchHash(query, category.value, year.value, filter === category ? '' : kind.value));
      });
    }
    document.getElementById('clear-search').addEventListener('click', () => {
      navigate('#' + current);
      nav.querySelector('[aria-current]').focus({ preventScroll: true });
    });
    document.querySelector('.skip').addEventListener('click', event => {
      event.preventDefault();
      const main = document.getElementById('main');
      main.tabIndex = -1;
      main.focus({ preventScroll: true });
      main.scrollIntoView();
    });
    document.getElementById('intro').addEventListener('enterportfolio', () => {
      history.replaceState(null, '', './');
      readHash();
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }, { once: true });
    window.addEventListener('hashchange', readHash);
    readHash();
    if (!resume.childElementCount && !query) display(current);
  }

  function copyAddress() {
    const email = document.querySelector('#contact .email');
    const copy = button('', 'copy');
    const copyIcon = icon('copy');
    const checkIcon = icon('check');
    checkIcon.classList.add('copy-check');
    copy.append(copyIcon);
    copy.setAttribute('aria-label', '이메일 주소 복사');
    const message = el('span', '', 'copy-message');
    message.setAttribute('role', 'status');
    email.append(copy, message);
    let timer;
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(window.PORTFOLIO.email);
        copy.replaceChildren(checkIcon);
        message.textContent = '이메일 주소를 복사했습니다.';
      } catch {
        copy.replaceChildren(copyIcon);
        const range = document.createRange();
        range.selectNodeContents(email.querySelector('a'));
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        message.textContent = '이메일 주소를 선택했습니다. 직접 복사해 주세요.';
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        copy.replaceChildren(copyIcon);
        message.textContent = '';
      }, 1500);
    };
  }

  function projectGallery(block, group) {
    const tabs = gallery.querySelector('.choices');
    if (!group.items.length) return;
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
    gallery.addEventListener('keydown', event => {
      const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!direction || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      const total = project.screens.length;
      select((activeIndex + direction + total) % total);
      if (tabs.contains(document.activeElement)) tabs.children[activeIndex].focus();
    });
    block.querySelectorAll('.project').forEach((row, i) => {
      const item = group.items[i];
      if (!item.screens?.length) return;
      const preview = button('', 'preview');
      preview.setAttribute('aria-haspopup', 'dialog');
      const shots = item.screens.map(([file], index) => {
        const image = new Image(1440, 900);
        image.alt = '';
        image.loading = 'lazy';
        image.src = 'assets/previews/' + file;
        preview.append(image);
        return image;
      });
      let frame = 0;
      function show(index) {
        frame = index;
        shots.forEach((shot, i) => { shot.hidden = i !== index; });
        preview.setAttribute('aria-label', item.title + ' ' + item.screens[index][1] + ' 화면 크게 보기');
      }
      // Only scrub after crossing a boundary, so arriving over a preview never replaces its cover.
      let previousZone;
      preview.onpointermove = event => {
        if (event.pointerType !== 'mouse') return;
        const zone = Math.floor(event.offsetX * shots.length / preview.clientWidth);
        if (previousZone !== undefined && zone !== previousZone && shots[zone]) show(zone);
        previousZone = zone;
      };
      preview.onpointerleave = () => { previousZone = undefined; };
      preview.onkeydown = event => {
        if (!['ArrowRight', 'ArrowLeft'].includes(event.key)) return;
        event.preventDefault();
        show((frame + shots.length + (event.key === 'ArrowRight' ? 1 : -1)) % shots.length);
      };
      preview.append(icon('expand'));
      preview.onclick = () => open(item, frame);
      show(0);
      row.prepend(preview);
    });
  }

  gallery.querySelector('.close').onclick = () => gallery.close();
  gallery.addEventListener('click', event => {
    if (event.target !== gallery) return;
    const rect = gallery.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) gallery.close();
  });
  setupViews();
  copyAddress();
})();
