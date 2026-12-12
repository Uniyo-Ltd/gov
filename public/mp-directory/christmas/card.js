const node = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text != null) element.textContent = text;
  return element;
};

function sourceLink(label, href) {
  const link = node('a', 'collectible-source', label);
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

const britishDate = value => {
  if (!value) return '';
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.valueOf()) ? '' : new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
  }).format(date);
};

/** Open a story on the page's native #story dialog. */
export function openCard(row, story, trigger) {
  const dialog = document.querySelector('dialog#story, #civic-advent dialog.advent-dialog');
  if (!dialog) return;

  const lines = Array.isArray(story?.lines) ? story.lines.slice(0, 3) : [];
  const card = node('div', 'collectible');
  card.setAttribute('role', 'region');
  card.setAttribute('aria-label', `${story?.title || row.topic}, day ${story?.day || row.day}`);
  const flipper = node('div', 'collectible-flipper');
  const front = node('section', 'collectible-face collectible-front');
  front.setAttribute('aria-label', 'Card front');
  const back = node('section', 'collectible-face collectible-back');
  back.setAttribute('aria-label', 'Card details');
  back.inert = true;

  const close = node('button', 'collectible-close', '×');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close card');
  close.addEventListener('click', () => dialog.close());
  const ornament = node('span', 'collectible-star', '✦');
  ornament.setAttribute('aria-hidden', 'true');
  const day = Number(story?.day ?? row.day);
  const top = node('div', 'collectible-topline', `${day} December`);
  const art = node('img', 'collectible-art');
  art.src = new URL(`story-${Number(row.day)}.webp`, import.meta.url).href;
  art.alt = '';
  art.draggable = false;
  const heading = node('h2', 'collectible-title', story?.title || row.topic);
  heading.id = 'collectible-title';
  const copy = node('div', 'collectible-lines');
  for (const line of lines) copy.append(node('p', '', String(line).slice(0, 27)));
  const flip = node('button', 'collectible-flip-button');
  flip.type = 'button';
  flip.setAttribute('aria-label', 'Flip card for details');
  flip.append(node('span', '', 'Flip for details'), node('span', 'collectible-flip-icon', '↻'));

  const backTop = node('div', 'collectible-topline', 'THE STORY');
  const backTitle = node('h2', 'collectible-title collectible-back-title', row.name);
  const seat = node('p', 'collectible-seat', row.seat);
  const detail = node('p', 'collectible-detail', story?.detail || '');
  const dateText = britishDate(row.date);
  const date = node('time', 'collectible-date', dateText);
  if (dateText) date.dateTime = row.date;
  const source = sourceLink('Read Parliament’s answer ↗', row.source);
  const flipBack = node('button', 'collectible-flip-button collectible-flip-back');
  flipBack.type = 'button';
  flipBack.append(node('span', 'collectible-flip-icon', '↻'), node('span', '', 'Flip back'));

  const setFlipped = flipped => {
    card.classList.toggle('is-flipped', flipped);
    front.inert = flipped;
    back.inert = !flipped;
    flip.setAttribute('aria-pressed', String(flipped));
    flipBack.setAttribute('aria-pressed', String(!flipped));
  };
  flip.addEventListener('click', () => { setFlipped(true); flipBack.focus(); });
  flipBack.addEventListener('click', () => { setFlipped(false); flip.focus(); });

  front.append(ornament, top, art, heading, copy, flip);
  back.append(backTop, backTitle, seat, detail, date, source, flipBack);
  flipper.append(front, back);
  card.append(flipper, close);
  dialog.replaceChildren(card);
  dialog.setAttribute('aria-labelledby', 'collectible-title');
  dialog.classList.add('collectible-dialog');

  if (!dialog.dataset.collectibleEvents) {
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (dialog.dataset.collectibleReturnFocus === 'true') {
        dialog.dataset.collectibleReturnFocus = 'false';
        if (dialog._cardTrigger?.isConnected) dialog._cardTrigger.focus({ preventScroll: true });
      }
    });
    dialog.addEventListener('cancel', () => { dialog.dataset.collectibleReturnFocus = 'true'; });
    dialog.dataset.collectibleEvents = 'true';
  }
  dialog._cardTrigger = trigger;
  dialog.dataset.collectibleReturnFocus = 'true';
  if (!dialog.open) dialog.showModal();
  close.focus({ preventScroll: true });
}
