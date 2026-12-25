(() => {
  'use strict';
  const { groups, section, link } = window.resumeUI;
  const find = selector => document.querySelector(selector);
  const nav = Array.from(document.querySelectorAll('[data-field]'));
  const search = find('#keyword');
  const activity = find('#activity');
  const year = find('#year');
  const records = find('#records');
  const status = find('#status');
  const filters = find('#filters');
  let selected;

  function makeUrl(field, query, kind, date) {
    const params = new URLSearchParams();
    if (field) params.set('field', field);
    if (query) params.set('q', query);
    if (kind) params.set('kind', kind);
    if (date) params.set('year', date);
    const suffix = params.toString();
    return 'history.html' + (suffix ? '?' + suffix : '');
  }

  function render() {
    const field = selected?.field || '';
    const label = selected?.name || '전체 이력';
    document.title = label + ' | 이영찬';
    const query = search.value.trim().normalize('NFC').toLowerCase();
    const terms = query.split(/\s+/).filter(Boolean);
    const type = selected?.kinds?.[activity.value];
    for (const a of nav) {
      a.href = makeUrl(a.dataset.field, a.dataset.field ? search.value.trim() : '');
      if (a.dataset.field === field) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }

    const source = document.createDocumentFragment();
    let count = 0;
    for (const group of selected ? [selected] : groups) {
      const items = group.items.filter(item => {
        if (year.value && !item.date.includes(year.value)) return false;
        if (type && type !== item.kind) return false;
        const category = group.field === 'research' ? item.kind + ' 논문' : item.kind || group.name;
        const content = [category, item.date, item.org, item.title, item.note, item.role]
          .filter(Boolean).join(' ').normalize('NFC').toLowerCase();
        return terms.every(term => content.includes(term));
      });
      if (!items.length) continue;
      count += items.length;
      source.append(section({ ...group, items }, !selected && !query));
    }
    const filtered = query || type || year.value;
    status.classList.toggle('sr', !!count && !filtered);
    status.textContent = count ? '검색 결과 ' + count + '건' : '조건에 맞는 이력이 없습니다.';
    if (count && !filtered) status.textContent = label + ' ' + count + '건';
    if (filtered) status.append(link('조건 지우기', makeUrl(field)));
    records.replaceChildren(source);
  }

  function readLocation() {
    const params = new URLSearchParams(location.search);
    const name = params.get('field') === 'business' ? 'profile' : params.get('field');
    selected = groups.find(group => group.field === name);
    search.value = (params.get('q') || '').slice(0, 80);

    filters.hidden = !selected?.kinds;
    activity.replaceChildren(new Option('전체 유형', ''));
    year.replaceChildren(new Option('전체 연도', ''));
    if (selected?.kinds) {
      const kinds = selected.kinds;
      for (const [value, label] of Object.entries(kinds)) activity.add(new Option(label, value));
      const years = [...new Set(selected.items.flatMap(item => item.date.match(/20\d\d/g)))].sort().reverse();
      for (const value of years) year.add(new Option(value + '년', value));
      const kind = params.get('kind');
      if (Object.hasOwn(kinds, kind)) activity.value = kind;
      const date = params.get('year');
      if (years.includes(date)) year.value = date;
    }
    render();
  }

  function update() {
    const url = makeUrl(selected?.field, search.value.trim(), activity.value, year.value);
    history.replaceState(null, '', url);
    render();
  }

  search.addEventListener('input', event => { if (!event.isComposing) update(); });
  search.addEventListener('compositionend', update);
  find('#search').addEventListener('submit', event => { event.preventDefault(); update(); });
  year.addEventListener('change', update);
  activity.addEventListener('change', update);
  window.addEventListener('popstate', readLocation);
  readLocation();
})();
