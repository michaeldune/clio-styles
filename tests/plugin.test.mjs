import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FILES } from '../scripts/build-zip.mjs';
import { styledPrompt } from '../src/prompt.mjs';

const here = (name) => fileURLToPath(new URL(`../${name}`, import.meta.url));
const read = (name) => readFileSync(here(name), 'utf8');
const clio = JSON.parse(read('src/library.json'));
const more = JSON.parse(read('src/more.json'));
const styles = [...clio.styles, ...more.styles];

test('every style has a name of its own, prose, a tradition and a shipped picture', () => {
  assert.equal(new Set(styles.map((s) => s.name.toLowerCase())).size, styles.length);
  assert.equal(FILES.filter((f) => f.endsWith('.jpg')).length, styles.length);
  for (const s of styles) {
    assert.ok(s.prose && s.tradition, s.name);
    assert.ok(existsSync(here(s.thumb)) && FILES.includes(s.thumb), s.name);
  }
});

test('the prompt matches the Clio node: name without its number, prose, subject', () => {
  assert.equal(styledPrompt({ name: 'Film Noir (2)', prose: 'Deep shadow' }, ' a cat '), 'Style: Film Noir: Deep shadow. Subject: a cat');
  assert.equal(styledPrompt(null, ' a cat '), 'a cat');
});

test('the zip stays under the 100 MB SimpliGen downloads', () => {
  const bytes = FILES.filter((f) => existsSync(here(f))).reduce((sum, f) => sum + statSync(here(f)).size, 0);
  assert.ok(bytes < 95 * 1024 * 1024, `${Math.round(bytes / 1048576)} MB`);
});

test('the page has no inline script, and its run button preset is in the manifest', () => {
  const html = read('index.html');
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i);
  const { storePresets } = JSON.parse(read('simpligen-plugin.json'));
  assert.deepEqual([...html.matchAll(/<simpligen-run-button[^>]*preset="([^"]*)"/g)].map((m) => m[1]), storePresets);
});

test('every id the script looks up is on the page', () => {
  const html = read('index.html');
  const ids = [...read('src/main.ts').matchAll(/\$(?:<[^(]*>)?\('([^']+)'\)/g)].map((m) => m[1]);
  assert.ok(ids.length > 30);
  for (const id of ids) assert.ok(html.includes(`id="${id}"`), id);
});
