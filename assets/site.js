(() => {
  'use strict';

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

  function section(group, preview) {
    const { field, items, name } = group;
    const block = el('section', '', 'section');
    block.dataset.category = field;
    block.id = field === 'projects' ? 'work' : field;
    const title = el('h2', name, 'section-heading');
    if (!preview) title.append(el('span', items.length + '건', 'count'));
    const list = el('ul');
    let visible = items;
    if (preview) {
      visible = field === 'profile' ? items.slice(-previewSize) : items.slice(0, previewSize);
    }
    list.append(...visible.map(item => record(item, field)));
    block.append(title, list);
    if (preview && items.length > previewSize) {
      block.append(link(name + ' 전체 ' + items.length + '건 보기', 'history.html?field=' + field, 'more'));
    }
    return block;
  }

  window.resumeUI = { groups, el, link, record, section, previewSize };
  const resume = document.getElementById('resume');
  if (!resume) return;
  const mail = link(email, 'mailto:' + email);
  const call = link(phone, 'tel:+82' + phone.replace(/\D/g, '').slice(1));
  mail.setAttribute('aria-label', '이메일 ' + email);
  call.setAttribute('aria-label', '전화 ' + phone);
  document.getElementById('contact').append(mail, call);
  resume.append(...groups.map(group => section(group, true)));
})();
