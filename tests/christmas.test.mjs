import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const loadJson = async relative => JSON.parse(await readFile(path.join(root, relative), 'utf8'));
const exists = async relative => {
  try { await readFile(path.join(root, relative)); return true; }
  catch (error) { if (error.code === 'ENOENT') return false; throw error; }
};

test('Christmas calendar has 24 matching, distinct stories with concise fronts and dated sources', async () => {
  const [rows, stories] = await Promise.all([
    loadJson('public/mp-directory/advent.json'),
    loadJson('public/mp-directory/christmas/stories.json')
  ]);
  assert.equal(rows.length, 24);
  assert.equal(stories.length, 24);
  assert.deepEqual(rows.map(row => row.day), Array.from({ length: 24 }, (_, i) => i + 1));
  assert.deepEqual(stories.map(story => story.day), rows.map(row => row.day));
  assert.equal(new Set(stories.map(story => story.title.trim().toLocaleLowerCase('en-GB'))).size, 24);

  for (const [row, story] of rows.map((row, i) => [row, stories[i]])) {
    assert.equal(story.id, row.id, `day ${row.day} member identity`);
    assert.ok(story.title.trim());
    assert.ok(story.lines.length >= 1 && story.lines.length <= 3, `day ${row.day} front line count`);
    assert.ok(story.lines.every(line => line.trim() && line.length <= 27), `day ${row.day} front lines are short`);
    assert.ok(row.name && row.seat, `day ${row.day} source identity`);
    assert.match(row.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(!Number.isNaN(Date.parse(`${row.date}T00:00:00Z`)), `day ${row.day} source date`);
    assert.match(row.source, /^https:\/\//, `day ${row.day} source link`);
    assert.ok(await exists(`public/mp-directory/christmas/story-${row.day}.webp`), `day ${row.day} story artwork`);
  }
});

test('every calendar row has a distinct local JPEG portrait', async () => {
  const rows = await loadJson('public/mp-directory/advent.json');
  const ids = rows.map(row => row.id);
  assert.equal(new Set(ids).size, ids.length, 'portrait member IDs are distinct');

  for (const row of rows) {
    assert.ok(Number.isInteger(row.id) && row.id > 0, `day ${row.day} has a valid member ID`);
    const portrait = await readFile(path.join(root, `public/mp-directory/christmas/portraits/${row.id}.jpg`));
    assert.ok(portrait.length >= 3, `day ${row.day} portrait is not empty`);
    assert.deepEqual(portrait.subarray(0, 3), Buffer.from([0xff, 0xd8, 0xff]), `day ${row.day} portrait has JPEG magic`);
  }
});

test('page headline matches the requested wording', async () => {
  const page = await readFile(path.join(root, 'src/app/page.tsx'), 'utf8');
  const heading = page.match(/<h1>([\s\S]*?)<\/h1>/)?.[1];
  assert.ok(heading, 'page has an H1');
  const normalized = heading.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  assert.equal(normalized, 'open a window to celebrate a public servant of the year');
});

test('all calendar and scene artwork is present', async () => {
  const assets = [
    ...Array.from({ length: 12 }, (_, i) => `ornament-${i + 1}.webp`),
    'owl.webp', 'fox.webp', 'palace.webp'
  ];
  for (const asset of assets) assert.ok(await exists(`public/mp-directory/christmas/${asset}`), asset);
});

test('demo links to the updated calendar and provides a phone root', async () => {
  const html = await readFile(path.join(root, 'demo/index.html'), 'utf8');
  assert.match(html, /href="\/"/);
  assert.match(html, /class="phone"/);
  assert.match(html, /iframe[^>]+src="\/"/);
});
