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
