import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const phases = [
  ['Foundations and first ship', 1, 7],
  ['Core build', 8, 14],
  ['Full-stack clients', 15, 21],
  ['Architecture and design', 22, 28],
  ['Production hardening', 29, 35],
  ['Customer and career readiness', 36, 45],
];

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const padded = day => String(day).padStart(2, '0');
const files = readdirSync(new URL('./content/', import.meta.url))
  .filter(name => /^\d\d\.json$/.test(name)).sort();
if (!files.length || files.length > 45 || files.some((file, i) => file !== `${padded(i + 1)}.json`)) {
  throw new Error('Use consecutive lesson files starting with 01.json, up to 45.json.');
}
const days = files.map(file => JSON.parse(read(`content/${file}`)));
const practice = JSON.parse(read('content/leetcode.json'));
if (practice.length !== 45 || practice.some(({ day, problem, bonus }, i) =>
  day !== i + 1 || !['Easy', 'Medium'].includes(problem.difficulty) ||
  (bonus && bonus.difficulty !== 'Hard'))) {
  throw new Error('Each day needs an Easy or Medium problem. Hard problems belong in bonus.');
}

// Match saved checkmarks by their text, even when the checklist is reordered.
const checkIds = days.map(({ checks }, index) => {
  const ids = checks.map(text => createHash('sha256').update(text.trim()).digest('hex').slice(0, 12));
  if (!ids.length || new Set(ids).size !== ids.length) {
    throw new Error(`Day ${index + 1} needs one or more distinct verification checks.`);
  }
  return ids;
});

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' };
const escape = text => text.replace(/[&<>"']/g, char => entities[char]);
const capitalize = text => text.slice(0, 1).toUpperCase() + text.slice(1);
const sentence = text => escape(/^(go |git |curl |gofmt |sqlc |go\.|pgx |k6 )/.test(text) ? text : capitalize(text));
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#icon-${name}"/></svg>`;
const icons = read('templates/icons.svg');
const symbols = Object.fromEntries([...icons.matchAll(/id="icon-([\w-]+)"/g)].map(([, name]) => [name, icon(name)]));

function template(name) {
  const html = read(`templates/${name}.html`);
  return values => html.replace(/\$\{(\w+)\}|\$(\w+)/g, (_, braced, plain) => {
    const key = braced || plain;
    if (Object.hasOwn(values, key)) return values[key];
    if (Object.hasOwn(symbols, key)) return symbols[key];
    throw new Error(`Missing ${key} in ${name}.html`);
  });
}

const layout = template('layout');
const home = template('home');
const lesson = template('day');
const post = template('post');

function practiceBlock(day) {
  const { problem, bonus } = practice[day - 1];
  const items = [problem, bonus].filter(Boolean).map(({ id, title, slug, difficulty }) => {
    const optional = difficulty === 'Hard' ? 'Optional · ' : '';
    return `<div class="problem">
      <span class="level ${difficulty}">${optional}${difficulty}</span>
      <a href="https://leetcode.com/problems/${escape(slug)}/" target="_blank" rel="noopener noreferrer">
        #${id} <span>${escape(title)}</span> ${icon('arrow')}
      </a>
      <label><input type="checkbox" data-problem="${id}" aria-label="Solved ${escape(title)}"> Solved</label>
    </div>`;
  }).join('');
  return `<div class="practice">${items}</div>`;
}

function row(day) {
  const number = padded(day);
  const prefix = `<span class="num">Day ${number}</span>`;
  if (day > days.length) return `<details class="upcoming"><summary>${prefix}Lesson upcoming
    <small>LeetCode practice</small>${icon('chevron')}</summary>${practiceBlock(day)}</details>`;
  return `<a class="row" data-row="${day}" href="days/${number}.html">${prefix}` +
    `<span>${escape(days[day - 1].title)}</span><small></small>${icon('arrow')}</a>`;
}

const roadmap = phases.map(([name, start, end], index) => {
  const rows = Array.from({ length: end - start + 1 }, (_, i) => row(start + i)).join('');
  return `
    <details class="phase" id="phase-${index + 1}"${index === 0 ? ' open' : ''}>
      <summary><span class="phase-no">Phase ${index + 1}</span>${name}
      <span class="range">Days ${start}–${end}</span>${icon('chevron')}</summary>
      ${rows}
    </details>`;
}).join('');
const breakdown = phases.map(([name, start, end]) =>
  `<div data-from="${start}" data-to="${end}">${name}<span></span></div>`
).join('');

function renderLesson(data, day) {
  const fields = {};
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'string') fields[key] = sentence(value);
  }
  return lesson({
    ...fields, day, practice: practiceBlock(day),
    dailyPost: post({ id: 'daily', label: 'Share your day' }),
    phase: phases.findIndex(([, , end]) => day <= end) + 1,
    badge: escape(data.badge.split(', earned')[0].replace(/\.+$/, '')),
    sources: data.sources.split('; ').map(text => `<li>${escape(text)}</li>`).join(''),
    prompts: Object.entries(data.prompts).map(([key, text]) =>
      `<details><summary>${escape(capitalize(key))}${icon('plus')}</summary>` +
      `<p>${escape(text)}</p><button class="copy">Copy prompt</button></details>`
    ).join(''),
    checks: data.checks.map(text =>
      `<label><input type="checkbox"><span>${escape(text)}</span></label>`
    ).join(''),
    previous: day > 1
      ? `<a href="${padded(day - 1)}.html">${icon('left')} Day ${day - 1}</a>`
      : '<a href="../index.html">Overview</a>',
    next: day < days.length
      ? `<a class="primary" href="${padded(day + 1)}.html">Day ${day + 1} ${icon('arrow')}</a>`
      : '<a href="../index.html#roadmap">View roadmap</a>',
  });
}

function writePage(day, title, description, body) {
  const html = layout({
    title: escape(title), description: escape(description), day, body, icons,
    base: day ? '../' : '', home: day ? '../index.html' : '',
    phases: breakdown, checks_attr: escape(JSON.stringify(checkIds)),
    recap: post({ id: 'recap', label: 'Share my progress' }),
    problemIds: practice.map(entry => entry.problem.id).join(','),
    bonusIds: practice.filter(entry => entry.bonus).map(entry => entry.bonus.id).join(','),
  });
  const file = day ? `days/${padded(day)}.html` : 'index.html';
  writeFileSync(new URL(`site/${file}`, import.meta.url), html);
}

mkdirSync(new URL('site/days/', import.meta.url), { recursive: true });
const availability = days.length < 45
  ? `Days 1–${days.length} are available. The rest are upcoming.`
  : 'All 45 days are available.';
writePage(0, 'From Hello World to Production',
  'Build Slotbook in 45 days with this hands-on software engineering roadmap.',
  home({ roadmap, availability }));
days.forEach((data, index) => {
  const day = index + 1;
  writePage(day, `Day ${day} · ${data.title}`, data.goal, renderLesson(data, day));
});
console.log(`Built homepage and ${days.length} lessons in site/`);
