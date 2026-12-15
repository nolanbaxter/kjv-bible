// Checks books/ and everything derived from it. Exits 1 if any check fails.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { ROOT, BOOKS, fileFor, loadVerses } = require('./bible');
const { buildPassages, applyPassages, serialize } = require('./build-red-letter-passages');

let failures = 0;
function check(name, problems) {
  console.log(`${problems.length ? 'FAIL' : 'ok  '}  ${name}`);
  for (const p of problems) console.log(`      ${p}`);
  failures += problems.length;
}
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

// File hashes. The manifest is in sha256sum format.
const manifest = new Map(read('books.sha256').trim().split(/\r?\n/).map((line) => {
  const [hash, file] = line.split(/\s+/);
  return [file, hash];
}));
const onDisk = fs.readdirSync(path.join(ROOT, 'books')).map((f) => `books/${f}`);
const expectedFiles = BOOKS.map((b) => `books/${fileFor(b)}`);
check('books/ holds exactly the 66 expected files, all listed in books.sha256', [
  ...expectedFiles.filter((f) => !onDisk.includes(f)).map((f) => `missing file: ${f}`),
  ...onDisk.filter((f) => !expectedFiles.includes(f)).map((f) => `extra file: ${f}`),
  ...expectedFiles.filter((f) => !manifest.has(f)).map((f) => `not in manifest: ${f}`),
  ...[...manifest.keys()].filter((f) => !expectedFiles.includes(f)).map((f) => `unexpected manifest entry: ${f}`),
]);
check('books/ matches books.sha256', onDisk.filter((f) => manifest.has(f)).filter((f) =>
  crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex') !== manifest.get(f)
).map((f) => `hash mismatch: ${f}`));

const verses = loadVerses();

// References, compared with the source text. openbible.com writes "Psalm", books/ uses "Psalms".
const reference = new Map(read('reference/pce-openbible.txt').replace(/^﻿/, '').split(/\r?\n/)
  .filter((line) => line.includes('\t'))
  .map((line) => {
    const tab = line.indexOf('\t');
    return [line.slice(0, tab).replace(/^Psalm /, 'Psalms '), line.slice(tab + 1)];
  }));
const ours = new Map(verses.map((v) => [v.ref, v.text]));
const count = (what, actual, expected) => (actual === expected ? [] : [`${actual} ${what}, expected ${expected}`]);
const bookCount = new Set(verses.map((v) => v.book)).size;
const chapterCount = new Set(verses.map((v) => `${v.book} ${v.chapter}`)).size;
check(`${bookCount} books, ${chapterCount} chapters, ${verses.length} verses`, [
  ...count('books', bookCount, 66),
  ...count('chapters', chapterCount, 1189),
  ...count('verses', verses.length, 31102),
  ...[...reference.keys()].filter((r) => !ours.has(r)).map((r) => `missing: ${r}`),
  ...[...ours.keys()].filter((r) => !reference.has(r)).map((r) => `extra: ${r}`),
]);

// Balanced and not nested, starting and ending closed.
function markupProblem(text, open, close) {
  let inside = false;
  for (const ch of text) {
    if (ch === open) {
      if (inside) return `nested ${open}`;
      inside = true;
    } else if (ch === close) {
      if (!inside) return `${close} without ${open}`;
      inside = false;
    }
  }
  return inside ? `unclosed ${open}` : null;
}
for (const [open, close, label] of [['{', '}', 'red letter'], ['[', ']', 'italics']]) {
  check(`${open} ${close} (${label}) balanced and not nested within every verse`,
    verses.map((v) => [v.ref, markupProblem(v.text, open, close)])
      .filter(([, problem]) => problem).map(([ref, problem]) => `${ref}: ${problem}`));
}

check('text matches reference/pce-openbible.txt once { } is removed',
  verses.filter((v) => reference.has(v.ref) && v.text.replace(/[{}]/g, '') !== reference.get(v.ref))
    .flatMap((v) => [`${v.ref}`, `  books:     ${v.text.replace(/[{}]/g, '')}`, `  reference: ${reference.get(v.ref)}`]));

// red_letter_passages.json, checked in both directions.
const { passages } = buildPassages(verses);
const stored = read('red_letter_passages.json');
check('red_letter_passages.json matches a fresh build',
  stored === serialize(passages) ? [] : ['file is out of date, run scripts/build-red-letter-passages.js']);
const restored = applyPassages(
  verses.map((v) => ({ ...v, text: v.text.replace(/[{}]/g, '') })), JSON.parse(stored));
check('applying the passages to the stripped text reproduces every { }',
  verses.filter((v) => restored.get(v.ref) !== v.text)
    .flatMap((v) => [v.ref, `  books:    ${v.text}`, `  restored: ${restored.get(v.ref)}`]));

const total = (ch) => verses.reduce((n, v) => n + v.text.split(ch).length - 1, 0);
const red = verses.filter((v) => v.text.includes('{'));
console.log(`\n{ total: ${total('{')}\n} total: ${total('}')}`);
console.log(`red-letter verses: ${red.length} in ${new Set(red.map((v) => v.book)).size} books`);
console.log(`red-letter passages: ${passages.length}`);

console.log(failures ? '\nValidation failed.' : '\nAll checks passed.');
process.exitCode = failures ? 1 : 0;
