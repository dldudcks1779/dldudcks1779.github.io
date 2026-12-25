(() => {
  'use strict';
  const { email, phone, lectures } = window.PORTFOLIO;

  function element(tag, text, className) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text) item.textContent = text;
    return item;
  }

  function link(text, url, className) {
    const a = element('a', text, className);
    a.href = url;
    return a;
  }

  function entry({ date, title, org, url, note, kind, caption }) {
    const li = element('li');
    const row = url ? link('', url, 'entry') : element('div', '', 'entry');
    const period = element('span', date, 'date');
    const text = element('span', '', 'entry-body');
    if (kind) text.append(element('span', kind, 'kind'));
    text.append(element('strong', title));
    if (caption) text.append(element('span', caption, 'caption'));
    text.append(element('span', [org, note].filter(Boolean).join(' · '), 'org'));
    row.append(period, text);
    if (url) row.append(element('span', '', 'out-icon'));
    li.append(row);
    return li;
  }

  for (const contacts of document.querySelectorAll('[data-contacts]')) {
    const mail = link(email, 'mailto:' + email, 'mail');
    const call = link(phone, 'tel:+82' + phone.replace(/\D/g, '').slice(1), 'phone');
    mail.setAttribute('aria-label', '이메일 보내기 ' + email);
    call.setAttribute('aria-label', '전화 걸기 ' + phone);
    contacts.append(mail, call);
  }

  const recent = document.querySelector('#recent');
  if (recent) {
    recent.append(...lectures.slice(0, 3).map(entry));
    const intro = document.querySelector('.intro');
    if ('IntersectionObserver' in window) {
      const home = document.querySelector('.mast a[href="#top"]');
      const work = document.querySelector('.mast a[href="#work"]');
      new IntersectionObserver(([item]) => {
        const current = item.isIntersecting ? home : work;
        (current === work ? home : work).removeAttribute('aria-current');
        current.setAttribute('aria-current', 'location');
      }).observe(intro);
    }
  }
  window.portfolioUI = { element, link, entry };
})();
