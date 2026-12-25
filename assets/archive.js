(() => {
  'use strict';
  const { careers, education, lectures, mentoring, papers } = window.PORTFOLIO;
  const { element, link, entry } = window.portfolioUI;
  const find = selector => document.querySelector(selector);
  const nav = Array.from(document.querySelectorAll('[data-field]'));
  const search = find('#keyword');
  const activity = find('#activity');
  const year = find('#year');
  const records = find('#records');
  const status = find('#status');
  const tools = find('#teaching-tools');

  const projects = [
    {
      title: '마인드 한글',
      org: '한글 문서 편집기',
      date: '2026.12 저장소 개설',
      note: '인터넷 연결 없이 HWP와 HWPX 파일을 편집하는 데스크톱 앱입니다. 공개 편집기 rhwp Studio를 바탕으로 원본 보호, 로컬 복구, 문서 비교 기능을 개선하고 Windows와 macOS용으로 패키징했습니다.',
      links: [
        ['GitHub', 'https://github.com/dldudcks1779/mind-hangle'],
        ['최신 버전 받기', 'https://github.com/dldudcks1779/mind-hangle/releases/latest']
      ]
    },
    {
      title: '직접 조립한 노트북',
      org: 'LattePanda · Arduino · Python',
      date: '2026.03 저장소 개설',
      note: 'LattePanda 보드에 디스플레이와 키보드, 배터리를 연결했습니다. 아두이노로 측정한 배터리 잔량을 Python으로 받아 Windows 작업 표시줄에 표시했습니다.',
      links: [
        ['제작 영상', 'https://www.youtube.com/watch?v=sObPySG9LdM'],
        ['회로도와 코드', 'https://github.com/dldudcks1779/starbucks-laptop']
      ]
    },
    {
      title: 'KOICA 평가 대시보드',
      org: '한국국제협력단 평가실',
      note: '평가실 초급전문가로 일하며 평가 데이터를 관리하고 대시보드를 제작했습니다.',
      date: careers.find(item => item.org.includes('KOICA'))?.date
    }
  ];

  const businesses = careers.filter(item => item.title.startsWith('대표')).map(item => {
    const coding = item.org.includes('생각을코딩하다');
    return {
      date: item.date, title: item.org, org: item.title,
      note: coding
        ? 'AI 교육과 소프트웨어 개발을 함께 합니다. 기업 재직자 대상 업무 자동화 강의부터 대학의 로봇 실습까지, 현장에서 진행한 수업을 기록합니다.'
        : '아롯(AroT)이라는 이름으로 IoT 기기를 만듭니다. 부품을 연결하고 코드를 작성해 실제로 작동시키는 과정까지 영상으로 소개합니다.',
      links: coding ? [['생각을코딩하다 블로그', 'https://blog.naver.com/dldudcks1779']]
        : [['아롯 YouTube', 'https://www.youtube.com/@ar-ot']]
    };
  });

  const paperSummaries = {
    '10.3390/app14062424': '영상 속 사람의 행동을 인식하는 경량 프레임워크',
    '10.1007/s11042-020-09603-0': '딥러닝 객체 탐지의 실시간 처리를 위한 네트워크 가상화'
  };
  const research = papers.map(paper => {
    const caption = paperSummaries[paper.url.replace('https://doi.org/', '')];
    return { ...paper, caption, note: 'DOI' };
  });
  const years = Array.from(new Set([...lectures, ...mentoring].flatMap(item => item.date.match(/20\d\d/g) || []))).sort().reverse();
  for (const value of years) year.add(new Option(value + '년', value));
  const typeNames = { lecture: '강의', mentor: '멘토링', judge: '심사' };
  const groups = [
    { field: 'profile', name: '경력', items: careers },
    { field: 'profile', name: '학력', items: education },
    { field: 'projects', name: '개발 프로젝트', items: projects, feature: true },
    { field: 'business', name: '사업', items: businesses, feature: true },
    { field: 'research', name: '연구 논문', items: research },
    { field: 'teaching', name: '강의', items: lectures },
    { field: 'teaching', name: '멘토링·심사', items: mentoring }
  ];

  function feature(item) {
    const li = element('li', '', 'feature');
    const summary = element('div');
    summary.append(element('h3', item.title), element('p', item.org, 'org'));
    if (item.date) summary.append(element('span', item.date, 'date'));
    const details = element('div');
    details.append(element('p', item.note));
    if (item.links) {
      const links = element('div', '', 'resource-links');
      item.links.forEach(([label, href]) => links.append(link(label, href, 'outside')));
      details.append(links);
    }
    li.append(summary, details);
    return li;
  }

  function makeUrl(field, query, kind, date) {
    const params = new URLSearchParams();
    if (field) params.set('field', field);
    if (query) params.set('q', query);
    if (field === 'teaching' && kind) params.set('kind', kind);
    if (field === 'teaching' && date) params.set('year', date);
    const queryString = params.toString();
    return 'history.html' + (queryString ? '?' + queryString : '');
  }

  let selected;
  function render() {
    const section = nav.find(a => a.dataset.field === selected);
    const label = selected ? section.textContent + ' 이력' : '전체 이력';
    document.title = label + ' — 이영찬';
    const query = search.value.trim().normalize('NFC').toLowerCase();
    const terms = query.split(/\s+/).filter(Boolean);
    for (const a of nav) {
      a.href = makeUrl(a.dataset.field, a.dataset.field ? search.value.trim() : '');
      if (a === section) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    const teaching = selected === 'teaching';
    tools.hidden = !teaching;
    const source = document.createDocumentFragment();
    let count = 0;
    for (const group of groups) {
      if (selected && selected !== group.field) continue;
      const results = group.items.filter(item => {
        if (teaching && year.value && !item.date.includes(year.value)) return false;
        if (teaching && activity.value && typeNames[activity.value] !== (item.kind || '강의')) return false;
        const content = [item.kind || group.name, item.date, item.org, item.title, item.note, item.caption].join(' ').normalize('NFC').toLowerCase();
        return terms.every(term => content.includes(term));
      });
      if (!results.length) continue;
      count += results.length;
      const part = element('section', '', 'group');
      const heading = element('h2', group.name);
      heading.append(element('span', String(results.length), 'count'));
      const list = element('ul', '', group.feature ? 'features' : 'entries');
      list.append(...results.map(group.feature ? feature : entry));
      part.append(heading, list);
      source.append(part);
    }
    status.textContent = count ? label + ' ' + count + '건' : '조건에 맞는 이력이 없습니다.';
    status.classList.toggle('sr', !!count && !query && !teaching);
    if (query || (teaching && (activity.value || year.value))) {
      status.append(link('조건 지우기', makeUrl(selected), 'reset'));
    }
    records.replaceChildren(source);
  }

  function readLocation() {
    const params = new URLSearchParams(location.search);
    const name = params.get('field');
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
