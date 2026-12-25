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
  const tools = find('#teaching-tools');
  const courses = groups.filter(group => group.field === 'teaching').flatMap(group => group.items);
  const years = Array.from(new Set(courses.flatMap(item => item.date.match(/20\d\d/g) || []))).sort().reverse();
  for (const value of years) year.add(new Option(value + '년', value));
  const typeNames = { lecture: '강의', mentor: '멘토링', judge: '심사' };

  function makeUrl(field, query, kind, date) {
    const params = new URLSearchParams();
    if (field) params.set('field', field);
    if (query) params.set('q', query);
    if (field === 'teaching' && kind) params.set('kind', kind);
    if (field === 'teaching' && date) params.set('year', date);
    const suffix = params.toString();
    return 'history.html' + (suffix ? '?' + suffix : '');
  }

  let selected;
  function render() {
    const current = nav.find(a => a.dataset.field === selected);
    const label = selected ? current.textContent : '전체 이력';
    document.title = label + ' | 이영찬';
    const query = search.value.trim().normalize('NFC').toLowerCase();
    const terms = query.split(/\s+/).filter(Boolean);
    for (const a of nav) {
      a.href = makeUrl(a.dataset.field, a.dataset.field ? search.value.trim() : '');
      if (a === current) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    const teaching = selected === 'teaching';
    tools.hidden = !teaching;
    const source = document.createDocumentFragment();
    let count = 0;
    for (const group of groups) {
      if (selected && selected !== group.field) continue;
      const items = group.items.filter(item => {
        if (teaching && year.value && !item.date.includes(year.value)) return false;
        if (teaching && activity.value && typeNames[activity.value] !== (item.kind || '강의')) return false;
        const content = [item.kind || group.name, item.date, item.org, item.title, item.note, item.role].join(' ').normalize('NFC').toLowerCase();
        return terms.every(term => content.includes(term));
      });
      if (!items.length) continue;
      count += items.length;
      source.append(section({ ...group, items }, null, true));
    }
    const filtered = query || (teaching && (activity.value || year.value));
    status.classList.toggle('sr', !!count && !filtered);
    status.textContent = count ? label + ' ' + count + '건' : '조건에 맞는 이력이 없습니다.';
    if (filtered) status.append(link('조건 지우기', makeUrl(selected)));
    records.replaceChildren(source);
  }

  function readLocation() {
    const params = new URLSearchParams(location.search);
    const name = params.get('field') === 'business' ? 'profile' : params.get('field');
    selected = nav.some(a => a.dataset.field === name) ? name : '';
    search.value = (params.get('q') || '').slice(0, 80);
    const kind = params.get('kind');
    const date = params.get('year');
    activity.value = Object.prototype.hasOwnProperty.call(typeNames, kind) ? kind : '';
    year.value = years.includes(date) ? date : '';
    render();
  }
  function update() {
    const url = makeUrl(selected, search.value.trim(), activity.value, year.value);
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
