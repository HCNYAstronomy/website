const lessonList = document.querySelector('#lessons');
const lessonStatus = document.querySelector('#lesson-status');
const toolbar = document.querySelector('.toolbar');
const filters = toolbar.querySelectorAll('button');
const search = toolbar.querySelector('input');

const resources = [
  ['recording', 'Recording'],
  ['slides', 'Slides'],
  ['pptx', 'PPTX'],
  ['homework', 'Homework'],
  ['solutions', 'Solutions'],
];

function resourceUrl(value, download) {
  if (typeof value !== 'string') return '';
  const url = value.trim();
  if (!download && /^https:\/\//i.test(url)) return url;

  const path = url.replace(/^\.\//, '');
  const match = download
    ? /^(pptxs|pdfs)\/([^/\\]+\.pptx)$/i.exec(path)
    : /^(pdfs)\/([^/\\]+\.pdf)$/i.exec(path);
  return match ? './' + match[1] + '/' + encodeURIComponent(match[2]) : '';
}

function renderLesson(lesson) {
  const item = document.createElement('li');
  item.className = 'lesson';
  const heading = document.createElement('h2');
  const name = document.createElement('span');
  name.className = 'number';
  name.textContent = lesson.lesson.replace(/^Lesson (\d+)$/, (_, n) => n.padStart(2, '0'));
  heading.append(name, ' ', lesson.topic);

  const links = document.createElement('div');
  links.className = 'resources';
  for (const [key, label] of resources) {
    const download = key === 'pptx';
    const url = resourceUrl(lesson[key], download);
    if (!url) continue;

    const link = document.createElement('a');
    link.href = url;
    link.dataset.type = key;
    if (download) {
      link.download = '';
    } else {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    link.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#${key}"/></svg>`;
    link.append(label);
    link.setAttribute('aria-label', label + ' for ' + lesson.lesson + (download ? ' (downloads PowerPoint)' : ' (opens in a new tab)'));
    links.append(link);
  }

  item.dataset.status = links.childElementCount ? 'available' : 'upcoming';
  item.dataset.search = [lesson.lesson, lesson.topic].join(' ').toLowerCase();
  item.append(heading, links);
  return item;
}

function filterLessons() {
  const filter = toolbar.querySelector('[aria-pressed="true"]').dataset.filter;
  const query = search.value.trim().toLowerCase();
  const number = /^(?:lesson\s*)?0*(\d+)$/.exec(query);
  let count = 0;
  for (const item of lessonList.children) {
    const inFilter = filter === 'all' || filter === item.dataset.status;
    const matches = number
      ? item.dataset.search.startsWith('lesson ' + number[1] + ' ')
      : item.dataset.search.includes(query);
    item.hidden = !inFilter || !matches;
    if (!item.hidden) count++;
  }
  lessonStatus.classList.toggle('visually-hidden', count > 0);
  lessonStatus.textContent = count
    ? count + (count === 1 ? ' lesson' : ' lessons')
    : 'No matching lessons. Try another search or filter.';
}

for (const button of filters) {
  button.addEventListener('click', () => {
    for (const option of filters) option.setAttribute('aria-pressed', option === button);
    filterLessons();
  });
}
search.addEventListener('input', filterLessons);

function renderAdditionalNotes(notes) {
  const list = document.querySelector('#additional-notes-list');
  for (const note of notes) {
    const url = resourceUrl(note?.url, false);
    if (!url || typeof note.title !== 'string' || !note.title.trim()) continue;

    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = note.title.trim();
    item.append(link);
    list.append(item);
  }
  document.querySelector('#additional-notes-empty').hidden = list.childElementCount > 0;
}

async function loadLessons() {
  lessonStatus.textContent = 'Loading lessons…';
  try {
    const response = await fetch('./lessons.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error('Unable to fetch lessons.');
    const data = await response.json();
    const lessons = Array.isArray(data) ? data : data.lessons;
    const notes = data.additionalNotes;
    renderAdditionalNotes(Array.isArray(notes) ? notes : []);
    if (!lessons.length) {
      lessonStatus.textContent = 'Lessons will be posted here.';
      return;
    }
    const items = lessons.map(renderLesson);
    lessonList.replaceChildren(...items);
    for (const button of filters) {
      const filter = button.dataset.filter;
      const count = items.filter(item => filter === 'all' || item.dataset.status === filter).length;
      button.querySelector('span').textContent = count;
    }
    toolbar.hidden = false;
    filterLessons();
  } catch {
    lessonStatus.textContent = 'Lesson materials could not be loaded. Please refresh to try again.';
  }
}

loadLessons();

