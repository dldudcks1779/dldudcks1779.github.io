(() => {
  'use strict';
  const { groups, section, link } = window.resumeUI;
  const find = selector => document.querySelector(selector);
  const nav = Array.from(document.querySelectorAll('[data-field]'));
  const activity = find('#activity');
  const year = find('#year');
  const records = find('#records');
  const status = find('#status');
  const filters = find('#filters');
  let selected;

  function makeUrl(field, kind, date) {
    const params = new URLSearchParams();
    if (field) params.set('field', field);
    if (kind) params.set('kind', kind);
    if (date) params.set('year', date);
    const suffix = params.toString();
    return 'history.html' + (suffix ? '?' + suffix : '');
  }

  function render() {
    const field = selected?.field || '';
    const label = selected?.name || '전체 이력';
    document.title = label + ' | 이영찬';
    const type = selected?.kinds?.[activity.value];
    for (const a of nav) {
      if (a.dataset.field === field) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }

    const source = document.createDocumentFragment();
    let count = 0;
    for (const group of selected ? [selected] : groups) {
      const items = group.items.filter(item =>
        (!year.value || item.date.includes(year.value)) && (!type || type === item.kind));
      if (!items.length) continue;
      count += items.length;
      source.append(section({ ...group, items }, !selected));
    }
    const filtered = type || year.value;
    status.classList.toggle('sr', !!count && !filtered);
    status.textContent = count ? label + ' ' + count + '건' : '조건에 맞는 이력이 없습니다.';
    if (filtered) status.append(link('조건 지우기', makeUrl(field)));
    records.replaceChildren(source);
  }

  function readLocation() {
    const params = new URLSearchParams(location.search);
    const name = params.get('field') === 'business' ? 'profile' : params.get('field');
    selected = groups.find(group => group.field === name);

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
    const url = makeUrl(selected?.field, activity.value, year.value);
    history.replaceState(null, '', url);
    render();
  }

  year.addEventListener('change', update);
  activity.addEventListener('change', update);
  window.addEventListener('popstate', readLocation);
  readLocation();
})();
