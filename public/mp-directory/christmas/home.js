if (new URLSearchParams(location.search).get('check') === '1') location.replace(`/checker.html${location.search}`);

import { openCard } from './card.js';

const doors = document.querySelector('#doors');
const ornaments = [7, 2, 11, 4, 9, 1, 6, 12, 3, 8, 5, 10, 4, 11, 2, 8, 1, 9, 5, 12, 3, 7, 10, 6];
const tones = [0, 2, 1, 0, 1, 2, 2, 0, 1, 2, 0, 1, 1, 0, 2, 1, 2, 0, 1, 2, 0, 1, 2, 0];
async function loadCalendar() {
  try {
    const [rowsResponse, storiesResponse] = await Promise.all([
      fetch('/mp-directory/advent.json'),
      fetch('/mp-directory/christmas/stories.json')
    ]);
    if (!rowsResponse.ok || !storiesResponse.ok) throw new Error('Calendar unavailable');
    const [rows, stories] = await Promise.all([rowsResponse.json(), storiesResponse.json()]);
    if (!Array.isArray(rows) || rows.length !== 24 || !Array.isArray(stories)) throw new Error('Calendar data is invalid');
    const storyByKey = new Map(stories.map(story => [`${story.day}:${story.id}`, story]));
    const now = new Date();
    const today = now.getMonth() === 11 ? now.getDate() : 0;
    const fragment = document.createDocumentFragment();
    for (const row of rows) {
      const story = storyByKey.get(`${row.day}:${row.id}`);
      if (!story) throw new Error('A calendar story is missing');
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.day = String(row.day);
      button.className = `advent-door door-tone-${tones[row.day - 1]}`;
      button.setAttribute('aria-label', `Open window ${row.day}: ${story.title}`);
      if (row.day === today) button.classList.add('is-today');
      const number = document.createElement('span');
      number.className = 'door-number';
      number.textContent = String(row.day);
      const ornament = document.createElement('img');
      ornament.className = 'door-ornament';
      ornament.src = `/mp-directory/christmas/ornament-${ornaments[(row.day - 1) % ornaments.length]}.webp`;
      ornament.alt = '';
      ornament.loading = 'lazy';
      const knob = document.createElement('span');
      knob.className = 'door-knob';
      knob.setAttribute('aria-hidden', 'true');
      button.append(number, ornament, knob);
      fragment.append(button);
    }
    if (!fragment.childNodes.length) throw new Error('No matching stories');
    doors.replaceChildren(fragment);
    doors.addEventListener('click', event => {
      const button = event.target.closest('button[data-day]');
      if (!button || !doors.contains(button)) return;
      const row = rows.find(item => String(item.day) === button.dataset.day);
      const story = row && storyByKey.get(`${row.day}:${row.id}`);
      if (row && story) {
        button.classList.add('is-visited');
        openCard(row, story, button);
      }
    });
  } catch {
    doors.textContent = 'The windows are resting just now. Please refresh to try again.';
  }
}
loadCalendar();
