(() => {
  'use strict';
  const { email, phone, careers, lectures, mentoring, papers } = window.PORTFOLIO;
  const { awards, certifications, conferences, volunteering, events } = window.ACTIVITIES;
  const groups = [
    { field: 'profile', name: '경력', items: careers, format: 'career' },
    { field: 'projects', name: '프로젝트', items: window.PROJECTS, format: 'project' },
    { field: 'teaching', name: '강의', items: lectures },
    { field: 'teaching', name: '멘토링·심사', items: mentoring },
    { field: 'research', name: '학술지 논문', items: papers, format: 'paper' },
    { field: 'research', name: '학술대회 논문', items: conferences, format: 'paper' },
    { field: 'awards', name: '수상 및 선발', items: awards },
    { field: 'awards', name: '교육 수료', items: certifications },
    { field: 'activities', name: '행사 참여', items: events },
    { field: 'activities', name: '봉사 활동', items: volunteering }
  ];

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

  function record(item, format) {
    const row = el('li', '', format || 'item');
    const description = el('div', '', 'description');
    row.append(el('span', item.date, 'date'), description);
    if (format === 'career') {
      description.append(el('strong', item.org), el('span', item.title, 'position'));
      if (item.note) description.append(el('span', item.note, 'detail'));
    } else if (format === 'project') {
      description.append(el('strong', item.title), el('p', item.note));
      if (item.links.length) {
        const links = el('div', '', 'resources');
        for (const [label, url] of item.links) {
          const a = link(label, url);
          a.setAttribute('aria-label', item.title + ' ' + label);
          links.append(a);
        }
        description.append(links);
      }
    } else {
      const title = item.url ? link(item.title, item.url, 'title') : el('strong', item.title);
      const secondary = [item.org, item.role, item.kind, item.note].filter(Boolean);
      description.append(title);
      if (secondary.length) description.append(el('span', secondary.join(' · '), 'detail'));
    }
    return row;
  }

  function section(group, more, showCount = false) {
    const container = el('section', '', 'section');
    const head = el('div', '', 'section-heading');
    const title = el('h2', group.name);
    if (showCount) title.append(el('span', String(group.items.length), 'count'));
    head.append(title);
    if (more) head.append(link(more, 'history.html?field=' + group.field));
    const list = el('ul');
    list.append(...group.items.map(item => record(item, group.format)));
    container.append(head, list);
    return container;
  }
  window.resumeUI = { groups, link, section };

  const resume = document.getElementById('resume');
  if (!resume) return;
  const contact = document.getElementById('contact');
  const mail = link(email, 'mailto:' + email);
  const call = link(phone, 'tel:+82' + phone.replace(/\D/g, '').slice(1));
  mail.setAttribute('aria-label', '이메일 ' + email);
  call.setAttribute('aria-label', '전화 ' + phone);
  contact.append(mail, call);

  // Keep the résumé concise. The archive and PDF contain the full records.
  const highlights = [
    ['224526417020', 'AI 활용 창업 실무 교육'],
    ['224523247713', '다국어 AI 에이전트 개발 고급과정'],
    ['224441853528', '기업 재직자 대상 생성형 AI 사무 자동화'],
    ['224438757382', '시니어 대상 AI 기술 동향 심화반'],
    ['223892787559', 'ROS 기반 자율주행 로봇 실습과 비전 인식']
  ];
  const courses = [...lectures, ...mentoring];
  const selected = highlights.flatMap(([id, title]) => {
    const item = courses.find(row => row.url.endsWith('/' + id));
    return item ? [{ ...item, title, kind: item.kind || '강의' }] : [];
  });
  const projects = section(groups.find(group => group.field === 'projects'));
  projects.id = 'work';
  resume.append(
    section(groups.find(group => group.field === 'profile')),
    projects,
    section({ name: '주요 강의 및 멘토링', field: 'teaching', items: selected }, '교육 이력 전체 보기'),
    section({ name: '주요 논문', field: 'research', items: papers.slice(0, 2), format: 'paper' }, '논문 전체 보기'),
    section({ name: '주요 수상', field: 'awards', items: awards.slice(0, 4) }, '수상·수료 전체 보기')
  );
})();
