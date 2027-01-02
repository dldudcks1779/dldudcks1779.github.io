import PDFDocument from './vendor/pdfkit-0.22.0.mjs';

// A4 points. All tables share one date column, with year headings above the rows.
const left = 80, bodyX = left + 116;
const top = 68, bottom = 771, headingHeight = 31, yearHeight = 29, sectionGap = 29;
const coverFields = ['profile', 'education'];
const annualFields = ['projects', 'teaching', 'mentoring', 'judging'];
const fields = [...coverFields, ...annualFields, 'research'];
const ink = '#151515', lightRule = '#bcbcbc', blue = '#124aca';
const figures = ['tnum'];

function period(date) {
  const [start, end] = date.trim().split(/\s*[–—~-]\s*/);
  const [year, month = 0, day = 0] = start.split('.').map(Number);
  const key = year * 10000 + month * 100 + day;
  function format(value) {
    return value.split('.').map(part => part.padStart(2, '0')).join('.');
  }
  const label = [start, end].filter(Boolean).map(format).join(' ~ ');
  return { year, key, label };
}

// Break at spaces where possible, then at character boundaries for long words or URLs.
function wrap(doc, value, size, width) {
  doc.fontSize(size);
  const lines = [];
  for (const paragraph of value.split('\n')) {
    const first = lines.length;
    let line = '';
    for (const word of paragraph.trim().split(/\s+/)) {
      const next = line ? line + ' ' + word : word;
      if (doc.widthOfString(next) <= width) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      for (const char of word) {
        if (doc.widthOfString(line + char) > width) {
          lines.push(line);
          line = '';
        }
        line += char;
      }
    }
    // Leave a short phrase together instead of a single word on the last line.
    const previous = lines.at(-1);
    if (line && lines.length > first && doc.widthOfString(line) < width * 0.4 && previous.includes(' ')) {
      const words = previous.split(' ');
      while (words.length > 1) {
        const next = words.at(-1) + ' ' + line;
        const rest = words.slice(0, -1).join(' ');
        if (doc.widthOfString(next) > doc.widthOfString(rest)) break;
        words.pop();
        line = next;
      }
      lines[lines.length - 1] = words.join(' ');
    }
    if (line) lines.push(line);
  }
  return lines;
}

function measureRow(doc, field, item, right) {
  const date = period(item.date);
  const dateWidth = bodyX - left - 14;
  doc.fontSize(9.5);
  date.size = 9.5 * Math.min(1, dateWidth / doc.widthOfString(date.label, { features: figures }));
  const cells = [];
  function add(value, options = {}) {
    if (!value) return;
    const { size = 9.6, prefix } = options;
    const width = right - bodyX - 14 - (prefix ? 25 : 0);
    const lines = wrap(doc, value, size, width);
    cells.push({ ...options, lines, size, height: lines.length * 13.5 + 4 });
  }
  if (field === 'profile') {
    add(item.org + '   ' + item.title, { size: 10.2, bold: true, url: item.url });
    add(item.note, { muted: true });
  } else if (field === 'education') {
    add([item.org, item.title].filter(Boolean).join(' '), { size: 10.2 });
  } else {
    const project = field === 'projects';
    add(project ? [item.title, item.org].filter(Boolean).join(' · ') : item.org, { bold: true });
    if (!project) add(item.title);
    add(item.note);
    const url = project ? item.links?.[0]?.[1] : item.url;
    add(url, { size: 9, url, prefix: field === 'research' ? 'DOI' : '링크' });
  }
  const contentHeight = cells.reduce((sum, cell) => sum + cell.height, 0);
  const height = Math.max(30, contentHeight + (field === 'profile' ? 5 : 0));
  return { date, cells, contentHeight, height };
}

// Each page contains whole rows. Repeat the section heading and year after a page break.
function paginate(doc, groups, right) {
  const pages = [[]];
  let y = 283;
  function nextPage() {
    pages.push([]);
    y = top;
  }
  for (const field of fields) {
    const group = groups.find(g => g.field === field);
    if (!group?.items.length) continue;
    const order = field === 'profile' ? 1 : -1;
    const rows = group.items.map(item => measureRow(doc, field, item, right))
      .sort((a, b) => order * (a.date.key - b.date.key));
    const annual = annualFields.includes(field);
    if (pages.length === 1 && !coverFields.includes(field)) nextPage();
    // Move a short section as a unit instead of leaving its last entry on another page.
    const total = rows.reduce((sum, row, i) => sum + row.height +
      (annual && row.date.year !== rows[i - 1]?.date.year ? yearHeight : 0), headingHeight);
    if (total <= bottom - top && y + total > bottom) nextPage();
    for (let first = 0; first < rows.length;) {
      const space = headingHeight + (annual ? yearHeight : 0) + rows[first].height;
      if (space > bottom - top) throw new Error('A4 한 장을 초과하는 이력 항목입니다.');
      const second = rows[first + 1];
      const pair = space + (second?.height ?? 0)
        + (annual && second && second.date.year !== rows[first].date.year ? yearHeight : 0);
      if (y + space > bottom || (y > top && y + pair > bottom && pair <= bottom - top)) nextPage();
      const table = { name: group.name, y, rows: [] };
      pages.at(-1).push(table);
      y += headingHeight;
      while (first < rows.length) {
        const row = rows[first], next = rows[first + 1];
        row.showYear = annual && row.date.year !== table.rows.at(-1)?.date.year;
        const height = row.height + (row.showYear ? yearHeight : 0);
        if (y + height > bottom) break;
        if (row.showYear && table.rows.length && next?.date.year === row.date.year &&
            y + height + next.height > bottom) break;
        table.rows.push(row);
        y += height;
        first++;
      }
      if (first < rows.length) nextPage();
      else y += sectionGap;
    }
  }
  return pages;
}

export async function createResume(profile, font, photo) {
  const doc = new PDFDocument({
    size: 'A4', margin: 0, lang: 'ko-KR',
    info: { Title: profile.name + ' 이력서', Author: profile.name },
  });
  const chunks = [];
  const result = new Promise((resolve, reject) => {
    doc.on('data', chunk => chunks.push(chunk));
    doc.on('error', reject);
    doc.on('end', () => resolve(new Blob(chunks, { type: 'application/pdf' })));
  });
  doc.font(font);
  const center = doc.page.width / 2, right = doc.page.width - left;
  const pages = paginate(doc, profile.groups, right);

  function text(value, x, y, size, { bold, color = ink, centered, url, underline, features } = {}) {
    doc.fontSize(size).fillColor(color);
    if (centered) x -= doc.widthOfString(value) / 2;
    if (bold) doc.strokeColor(color).lineWidth(size * 0.037);
    const link = /^https?:\/\//i.test(url) ? url : undefined;
    doc.text(value, x, y, { lineBreak: false, baseline: 'middle', stroke: !!bold, fill: true, link, underline, features });
  }
  function rule(x, y, x2, y2, color = lightRule, width = 0.45) {
    doc.lineWidth(width).strokeColor(color).moveTo(x, y).lineTo(x2, y2).stroke();
  }
  function cover() {
    text('이     력     서', center, 78, 21, { bold: true, centered: true });
    doc.image(photo, left + 5, 128, { width: 85 });
    const info = [
      ['Name', profile.name + ' (' + profile.englishName + ')'],
      ['Birth', '1995.07.15'],
      ['Phone', profile.phone],
      ['Email', profile.email],
    ];
    info.forEach(([label, value], i) => {
      text(label, bodyX, 139 + i * 29, 12, { bold: true });
      text(value, bodyX + 67, 139 + i * 29, 12, { bold: true });
    });
  }
  function drawTable({ name, y, rows }) {
    doc.rect(left, y, right - left, headingHeight).fill('#efefef');
    text(name, left + 6, y + headingHeight / 2, 15, { bold: true });
    y += headingHeight;
    rule(left, y, right, y, ink, 2.4);
    rows.forEach((row, i) => {
      if (row.showYear) {
        const cy = y + yearHeight / 2 + 1;
        text(row.date.year + '년', left + 6, cy, 11.5, { bold: true, features: figures });
        rule(left + 56, cy, right, cy, '#b6b6b6', 0.55);
        y += yearHeight;
      }
      text(row.date.label, left + 7, y + row.height / 2, row.date.size, { features: figures });
      rule(bodyX, y + (i === 0 && !row.showYear ? 1.2 : 0), bodyX, y + row.height);
      let cy = y + (row.height - row.contentHeight) / 2;
      row.cells.forEach(({ prefix, size, lines, height, bold, url, muted }, k) => {
        if (k && !muted) rule(bodyX, cy, right, cy);
        if (prefix) text(prefix, bodyX + 7, cy + 8.75, 9);
        lines.forEach((line, j) => {
          text(line, bodyX + 7 + (prefix ? 25 : 0), cy + 8.75 + j * 13.5, size, {
            bold, color: prefix ? blue : muted ? '#474747' : ink, url, underline: !!prefix,
          });
        });
        cy += height;
      });
      y += row.height;
      const last = i === rows.length - 1 || rows[i + 1].showYear;
      rule(left, y, right, y, last ? ink : '#888888', last ? 0.85 : 0.55);
    });
  }
  pages.forEach((tables, index) => {
    if (index === 0) cover();
    else doc.addPage();
    tables.forEach(drawTable);
    text((index + 1) + '  /  ' + pages.length, center, 805, 9, { centered: true, color: '#666666' });
  });
  doc.end();
  return result;
}

async function asset(path) {
  const response = await fetch(new URL(path, import.meta.url));
  if (!response.ok) throw new Error(path + ' (' + response.status + ')');
  return response.arrayBuffer();
}

if (typeof self !== 'undefined') {
  self.onmessage = async ({ data }) => {
    try {
      const [font, photo] = await Promise.all([asset('./fonts/yc-resume.woff'), asset('./youngchan.jpg')]);
      self.postMessage({ pdf: await createResume(data, font, photo) });
    } catch (error) {
      self.postMessage({ error: error.message });
    }
  };
}
