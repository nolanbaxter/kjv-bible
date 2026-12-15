// Writes red_letter_passages.json: every unbroken stretch of red-letter text.
// Offsets count characters of the verse with all { } [ ] removed, end exclusive.
const fs = require('fs');
const path = require('path');
const { ROOT, loadVerses } = require('./bible');

const OUTPUT = path.join(ROOT, 'red_letter_passages.json');

// Plain verse text plus the red spans as offsets into it.
function parseVerse(text) {
  let plain = '';
  const spans = [];
  for (const ch of text) {
    if (ch === '{') spans.push({ start: plain.length });
    else if (ch === '}') spans.at(-1).end = plain.length;
    else if (ch !== '[' && ch !== ']') plain += ch;
  }
  return { plain, spans };
}

function buildPassages(verses) {
  const passages = [];
  // Whitespace or punctuation between } and { in one verse. These do not end a passage.
  // ponytail: gaps are reported but not stored, so applyPassages could not restore one.
  // books/ has none. If that changes, validate.js fails and the format needs a gaps field.
  const gaps = [];
  let current = null; // the passage that is still open at the end of the previous verse
  let book = null;

  for (const verse of verses) {
    if (verse.book !== book) current = null;
    book = verse.book;
    const { plain, spans } = parseVerse(verse.text);
    let position = 0;
    for (const span of spans) {
      const between = plain.slice(position, span.start);
      const firstInVerse = span === spans[0];
      const continues = current && (firstInVerse ? /^\s*$/ : /^[\s\p{P}]*$/u).test(between);
      if (continues) {
        if (firstInVerse) current.verses++;
        else gaps.push({ ref: verse.ref, between });
      } else {
        current = { start: { ref: verse.ref, offset: span.start }, end: null, verses: 1 };
        passages.push(current);
      }
      current.end = { ref: verse.ref, offset: span.end };
      position = span.end;
    }
    if (!spans.length || position !== plain.length) current = null;
  }
  return { passages, gaps };
}

// The reverse: puts { } back. Takes verses whose text has [ ] but no { }, returns ref -> text.
function applyPassages(verses, passages) {
  const index = new Map(verses.map((v, i) => [v.ref, i]));
  const spans = verses.map(() => []);
  for (const { start, end } of passages) {
    const first = index.get(start.ref);
    const last = index.get(end.ref);
    for (let i = first; i <= last; i++) {
      spans[i].push({
        start: i === first ? start.offset : 0,
        end: i === last ? end.offset : Infinity,
      });
    }
  }
  return new Map(verses.map((v, i) => {
    let out = '';
    let offset = 0;
    let red = false;
    for (const ch of v.text) {
      // At a shared position, { goes outside [ and } goes outside ].
      if (ch !== ']') {
        if (red && spans[i].some((s) => s.end === offset)) { out += '}'; red = false; }
        if (!red && spans[i].some((s) => s.start === offset)) { out += '{'; red = true; }
      }
      out += ch;
      if (ch !== '[' && ch !== ']') offset++;
    }
    return [v.ref, red ? `${out}}` : out];
  }));
}

const serialize = (passages) => `[\n${passages.map((p) => `  ${JSON.stringify(p)}`).join(',\n')}\n]\n`;

module.exports = { OUTPUT, buildPassages, applyPassages, serialize };

if (require.main === module) {
  const { passages, gaps } = buildPassages(loadVerses());
  fs.writeFileSync(OUTPUT, serialize(passages));
  const longest = passages.reduce((a, b) => (b.verses > a.verses ? b : a));
  console.log(`${passages.length} passages written to ${path.basename(OUTPUT)}`);
  console.log(`longest: ${longest.start.ref} to ${longest.end.ref}, ${longest.verses} verses`);
  console.log(`whitespace or punctuation gaps between spans: ${gaps.length}`);
  for (const g of gaps) console.log(`  ${g.ref}: ${JSON.stringify(g.between)}`);
}
