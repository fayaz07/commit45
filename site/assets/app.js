'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const day = Number(document.body.dataset.day);
const checkIds = JSON.parse(document.body.dataset.checks);
const days = checkIds.map((_, index) => index + 1);
// Preserve progress saved under the original site name.
const key = 'ship45.progress';
const panel = $('#progress');
const boxes = all('.verify input');
const notes = $('#notes');
const problems = all('[data-problem]');
const practiceScore = $('#solved-total');
const mainIds = practiceScore.dataset.main.split(',').map(Number);
const bonusIds = practiceScore.dataset.bonus.split(',').map(Number);
const base = day ? '../' : '';
const empty = () => ({schemaVersion: 1, days: {}, solved: []});
let progress = empty();

function valid(data) {
  if (data?.schemaVersion !== 1 || !data.days || Array.isArray(data.days) ||
      typeof data.days !== 'object') return false;
  if (data.solved !== undefined && (!Array.isArray(data.solved) ||
      data.solved.length > 500 || !data.solved.every(Number.isSafeInteger))) return false;
  return Object.entries(data.days).every(([n, item]) =>
    days.includes(Number(n)) && String(Number(n)) === n &&
    Array.isArray(item?.checks) && item.checks.length <= 100 &&
    item.checks.every(value => typeof value === 'string' && /^[0-9a-f]{12}$/.test(value)) &&
    typeof item.notes === 'string' && item.notes.length <= 12000);
}
function load() {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null') ?? empty();
    if (!valid(data)) throw new Error('Unknown format');
    progress = {solved: [], ...data};
  } catch {
    $('#warning').hidden = false;
  }
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(progress));
    $('#warning').hidden = true;
  } catch {
    $('#warning').hidden = false;
  }
}
function complete(n) {
  return progress.days[n] && checkIds[n-1].every(id => progress.days[n].checks.includes(id));
}

// Keep the learner's edits until they explicitly refresh a draft.
function draft(id, text) {
  const field = $(id + ' textarea');
  field.defaultValue = text;
  if (!field.dataset.edited && field.value !== text) field.value = text;
}
function paintPractice(done) {
  const solved = new Set(progress.solved);
  const main = mainIds.filter(id => solved.has(id)).length;
  const bonus = bonusIds.filter(id => solved.has(id)).length;
  practiceScore.textContent = `LeetCode · ${main}/45 daily · ${bonus}/6 optional Hard`;
  problems.forEach(box => box.checked = solved.has(Number(box.dataset.problem)));
  const count = main + bonus;
  const total = count ? ` I’ve solved ${count} LeetCode ${count === 1 ? 'problem' : 'problems'}${bonus ? ' including ' + bonus + ' Hard' : ''}.` : '';
  const headline = done.length === 45 ? 'I finished all 45 days of Commit45!' :
    done.length ? `I’ve completed ${done.length} of 45 days of Commit45.` : 'I’m starting Commit45!';
  const project = done.length === 45 ? 'I built Slotbook, a booking platform for clinics and salons.' :
    'I’m building Slotbook, a booking platform for clinics and salons.';
  draft('#recap', `${headline} ${project}${total}\n\n#Commit45 #BuildInPublic`);
  if (!day) return;
  const result = complete(day) ? $('.share').dataset.milestone :
    'Today’s focus on Slotbook is ' + $('.lesson h1').textContent + '.';
  const wins = problems.filter(box => box.checked).map(box => {
    const title = box.closest('.problem').querySelector('a span').textContent;
    return title + (bonusIds.includes(Number(box.dataset.problem)) ? ' (Hard)' : '');
  });
  const practice = wins.length ? '\n\nSolved on LeetCode — ' + wins.join(' and ') + '.' : '';
  draft('#daily', `Day ${day}/45 of Commit45\n\n${result}${practice}\n\n#Commit45 #BuildInPublic`);
}
function paint() {
  const done = days.filter(complete);
  paintPractice(done);
  const percent = Math.round(done.length / 45 * 100) + '%';
  $('.ring').style.setProperty('--percent', percent);
  $('#percent').textContent = percent;
  $('progress').value = done.length;
  all('[data-total]').forEach(el => el.textContent = done.length + ' of 45 days');
  all('[data-from]').forEach(el => {
    const start = Number(el.dataset.from), end = Number(el.dataset.to);
    const count = done.filter(n => n >= start && n <= end).length;
    el.querySelector('span').textContent = count + ' / ' + (end - start + 1);
  });
  const next = days.find(n => !complete(n));
  all('.resume').forEach(a => {
    a.href = base + (next ? 'days/' + String(next).padStart(2, '0') + '.html' : 'index.html#roadmap');
    a.querySelector('span').textContent = !next ? 'Review roadmap' :
      (progress.days[next] || done.length ? 'Continue Day ' : 'Start Day ') + next;
  });
  all('[data-row]').forEach(row => {
    const n = row.dataset.row;
    row.classList.toggle('done', !!complete(n));
    row.querySelector('small').textContent = complete(n) ? 'Complete' :
      progress.days[n] ? 'In progress' : '';
  });
  if (day) {
    const current = progress.days[day];
    boxes.forEach((box, i) => box.checked = current?.checks.includes(checkIds[day-1][i]) || false);
    if (notes.value !== (current?.notes || '')) notes.value = current?.notes || '';
    $('.badge').classList.toggle('done', !!complete(day));
    $('#status').textContent = complete(day) ? 'Badge earned' : 'Day ' + day + ' badge';
    $('#saved').textContent = $('#warning').hidden ?
      (current ? 'Saved in this browser.' : 'Notes save automatically in this browser.') :
      'Changes are temporary. Export a backup before leaving.';
  }
}
function update() {
  const checks = checkIds[day-1].filter((id, i) => boxes[i].checked);
  if (checks.length || notes.value) {
    progress.days[day] = {checks, notes: notes.value};
  } else {
    delete progress.days[day];
  }
  save();
  paint();
}
boxes.forEach(box => box.addEventListener('change', update));
problems.forEach(box => box.onchange = () => {
  const solved = new Set(progress.solved);
  const id = Number(box.dataset.problem);
  if (box.checked) solved.add(id);
  else solved.delete(id);
  progress.solved = [...solved];
  save();
  paint();
});
notes?.addEventListener('input', update);
window.addEventListener('storage', event => {
  if (event.key === key || event.key === null) { load(); paint(); }
});
window.addEventListener('pageshow', event => {
  if (event.persisted) { load(); paint(); panel.close(); }
});
load();
paint();

all('[data-progress]').forEach(button => button.onclick = () => {
  $('#feedback').textContent = '';
  panel.showModal();
});
$('#close').onclick = () => panel.close();
panel.querySelector('a').onclick = () => panel.close();
panel.onclick = e => {
  const rect = panel.getBoundingClientRect();
  if (e.target === panel && (e.clientX < rect.left || e.clientX > rect.right ||
      e.clientY < rect.top || e.clientY > rect.bottom)) panel.close();
};
$('#export').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(progress, null, 2)], {type:'application/json'}));
  link.download = 'commit45-progress.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
};
$('#import').onclick = () => $('#file').click();
$('#file').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  try {
    if (file.size > 4_000_000) throw new Error();
    const data = JSON.parse(await file.text());
    if (!valid(data)) throw new Error();
    if ((Object.keys(progress.days).length || progress.solved.length) &&
        !confirm('Replace your current checks, practice and notes with this backup?')) return;
    progress = {solved: [], ...data};
    all('.post textarea').forEach(field => delete field.dataset.edited);
    save();
    paint();
    $('#feedback').textContent = $('#warning').hidden ? 'Progress restored.' : 'Restored for this session only.';
  } catch {
    $('#feedback').textContent = 'Choose a compatible Commit45 JSON backup. No changes were made.';
  }
};

all('.post').forEach(post => {
  const field = post.querySelector('textarea');
  const copy = post.querySelector('.copy-post');
  field.oninput = () => field.dataset.edited = 'true';
  post.querySelector('.refresh-post').onclick = () => {
    delete field.dataset.edited;
    field.value = field.defaultValue;
  };
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(field.value);
      copy.textContent = 'Copied';
    } catch {
      field.focus();
      field.select();
      copy.textContent = 'Selected. Use Copy.';
    }
    setTimeout(() => copy.textContent = 'Copy post', 2000);
  };
});
all('.copy').forEach(button => button.onclick = async () => {
  const prompt = button.previousElementSibling;
  try {
    await navigator.clipboard.writeText(prompt.textContent);
    button.textContent = 'Copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(prompt);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    button.textContent = 'Text selected. Use Copy.';
  }
  setTimeout(() => button.textContent = 'Copy prompt', 2000);
});
const menu = $('.menu');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', open);
  $('#nav').classList.toggle('open', open);
}
menu.onclick = () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') toggleMenu(false);
});
function revealPhase() {
  if (/^#phase-[1-6]$/.test(location.hash)) {
    const phase = $(location.hash);
    if (phase) phase.open = true;
  }
}
revealPhase();
window.addEventListener('hashchange', revealPhase);
const links = all('nav a');
function highlight() {
  let active = '#overview';
  if (day) active = '#roadmap';
  else if (window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2) active = '#faq';
  else for (const a of links) {
    if ($(a.hash).getBoundingClientRect().top <= 130) active = a.hash;
  }
  links.forEach(a => {
    if (a.hash === active) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
}
highlight();
addEventListener('scroll', highlight, {passive:true});
