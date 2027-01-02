(() => {
  'use strict';

  const portrait = document.querySelector('.profile .portrait');
  const holdTime = 3000;
  let hold;

  function reset() {
    if (!hold) return;
    clearTimeout(hold.prepare);
    clearTimeout(hold.trigger);
    clearTimeout(hold.timeout);
    hold.worker?.terminate();
    hold = null;
  }

  function fail(error) {
    console.error('이력서 PDF 생성 오류', error);
    reset();
  }

  function download() {
    if (!hold.ready || !hold.pdf) return;
    const url = URL.createObjectURL(hold.pdf);
    reset();
    const link = document.createElement('a');
    link.href = url;
    link.download = '이력서.pdf';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function prepare(job) {
    try {
      const title = document.querySelector('.profile h1');
      const { email, phone, education } = window.PORTFOLIO;
      const worker = new Worker('assets/resume-pdf.mjs?v=3', { type: 'module' });
      job.worker = worker;
      worker.onerror = event => { if (hold === job) fail(event); };
      worker.onmessage = ({ data }) => {
        if (hold !== job) return;
        if (data.error) return fail(data.error);
        job.pdf = data.pdf;
        download();
      };
      // Education appears only in the PDF, independently of the selected tab or search.
      worker.postMessage({
        name: title.firstChild.textContent.trim(),
        englishName: title.querySelector('span').textContent.trim(),
        email, phone,
        groups: [...window.resumeUI.groups, { field: 'education', name: '학력', items: education }],
      });
    } catch (error) {
      fail(error);
    }
  }

  function begin(input) {
    if (hold) return;
    const job = hold = { input };
    // Skip ordinary taps and prepare the PDF while the photo is held.
    job.prepare = setTimeout(() => prepare(job), 500);
    job.trigger = setTimeout(() => {
      job.ready = true;
      download();
    }, holdTime);
    job.timeout = setTimeout(() => fail('시간 초과'), 45000);
  }

  function release(input) {
    if (hold?.input === input && !hold.ready) reset();
  }

  portrait.addEventListener('contextmenu', event => event.preventDefault());
  portrait.addEventListener('pointerdown', event => {
    if (hold || !event.isPrimary || event.button !== 0) return;
    portrait.setPointerCapture(event.pointerId);
    begin(event.pointerId);
  });
  portrait.addEventListener('pointermove', event => {
    if (hold?.input !== event.pointerId) return;
    const rect = portrait.getBoundingClientRect();
    const distance = Math.hypot(event.clientX - rect.left - rect.width / 2,
      event.clientY - rect.top - rect.height / 2);
    if (distance > rect.width / 2) release(event.pointerId);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    portrait.addEventListener(type, event => release(event.pointerId));
  }
  portrait.addEventListener('keydown', event => {
    if (event.key === 'Escape') return reset();
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (!event.repeat) begin(event.key);
  });
  portrait.addEventListener('keyup', event => release(event.key));
  portrait.addEventListener('blur', () => { if (typeof hold?.input === 'string') reset(); });
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
})();
