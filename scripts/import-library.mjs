// Copies the style library out of a clone of clio-style-preview:
//   npm run import -- <path to the clone>
// Writes src/library.json (names, prose, traditions) and thumbs/NNN.jpg. The pictures get plain numbers for
// names, because the originals hold spaces and accents.
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = process.argv[2];
if (!from) throw new Error('Give the path of a clio-style-preview clone.');
const read = (name) => JSON.parse(readFileSync(join(from, name), 'utf8'));

const texts = new Map(read('styles.json').map((s) => [s.name, s]));
const manifest = read('gallery/manifest.json');
const section = manifest.sections.krea2;
const thumbs = join(root, 'thumbs');
rmSync(thumbs, { recursive: true, force: true });
mkdirSync(thumbs);

const styles = section.images.map((image, i) => {
  const text = texts.get(image.style);
  if (!text) throw new Error(`No style text for "${image.style}"`);
  const thumb = `thumbs/${String(i + 1).padStart(3, '0')}.jpg`;
  copyFileSync(join(from, 'gallery', image.thumb), join(root, thumb));
  return { name: image.style, prose: text.prompt, tradition: text.section, thumb };
});
if (styles.length !== texts.size) throw new Error(`${texts.size} style texts but ${styles.length} pictures`);

const commit = execFileSync('git', ['-C', from, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
writeFileSync(
  join(root, 'src/library.json'),
  `${JSON.stringify({ source: 'lumenastrum/clio-style-preview', commit, seed: manifest.seed, subject: manifest.subject_prompt, styles }, null, 1)}\n`,
);
console.log(`${styles.length} styles from ${commit.slice(0, 8)}`);
