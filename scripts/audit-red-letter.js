// Writes audit/red-letter.md, a list of red-letter spans worth checking by eye.
// Report only. It does not change anything in books/.
const fs = require('fs');
const path = require('path');
const { ROOT, loadVerses } = require('./bible');
const { buildPassages } = require('./build-red-letter-passages');

const verses = loadVerses();
const index = new Map(verses.map((v, i) => [v.ref, i]));
const item = (v) => `- ${v.ref}: ${v.text}`;
const inRange = (book, chapter, from, to) => verses.filter((v) =>
  v.book === book && +v.chapter === chapter && +v.verse >= from && +v.verse <= to);

// Found by reading the hits below and the edges of every passage. Not generated.
const FINDINGS = [
  ['Fixed', [
    ['Mark 10:32', 'Was all red. The whole verse is narration.'],
    ['Mark 10:33', 'Red used to start at "[Saying],".'],
    ['Mark 2:14', '"Follow me" had no red. Some printings leave it out, but the parallels in Matthew 9:9 and Luke 5:27 are red.'],
    ['Luke 8:8', '"And when he had said these things, he cried," used to be red.'],
    ['Luke 4:24', 'Red used to start at "And he said,".'],
    ['Luke 13:20', 'Red used to start at "And again he said,".'],
    ['Luke 18:31', 'Red used to start at "Then he took".'],
    ['Matthew 20:23', 'Had no red.'],
    ['Luke 23:46', 'Had no red.'],
    ['John 4:7', 'Had no red.'],
    ['John 13:11', '"Ye are not all clean" used to be red. The narrator is repeating what Jesus said in 13:10.'],
  ]],
  ['Judgment calls', [
    ['John 16:17', 'The disciples are quoting Jesus and the quote is red. Same in 16:18. Similar quotes in John 6:41-42, 7:36 and 8:22 are not red.'],
    ['Matthew 26:75', 'Unmarked. The narrator repeats an earlier saying. Same case in Mark 14:72, Luke 22:61 and John 21:23.'],
    ['Luke 24:7', 'Unmarked. The angels repeat an earlier saying.'],
    ['Acts 10:13', 'Unmarked. The voice in Peter\'s vision. Same case in Acts 10:15, 11:7 and 11:9.'],
    ['Revelation 16:15', 'Unmarked. Often printed in red.'],
    ['Revelation 21:5', 'Unmarked. The speaker on the throne, through 21:8. Some editions print this in red.'],
    ['Revelation 22:14', 'Verses 14, 15, 18 and 19 are unmarked, while 12, 13 and 16 are red.'],
  ]],
];

const isRed = (v) => v.text.includes('{');
const narration = /\{[^}]*\b(saith|said|answered)\b[^}]*\b(unto|to) (him|them|her)\b[^}]*\}/;
const widerNarration = /\{[^}]*(\bJesus\b|\b(he|they) (saith|said|answered)\b|\b(saith|said|answered|spake) (he|they)\b)[^}]*\}/;
const narrationHits = verses.filter((v) => narration.test(v.text));
const widerHits = verses.filter((v) => widerNarration.test(v.text) && !narration.test(v.text));

// Someone addressing a "Lord", "Master", "Rabbi" or "Sir" inside a span.
const addressHits = verses.filter((v) => /\{[^}]*\b(Lord|Master|Rabbi|[Ss]ir)[,;:.!?][^}]*\}/.test(v.text));

// Someone else's direct speech in the black text between two passages, at most this many verses apart.
const MAX_GAP = 3;
const speech = /\b(said|saith|say|saying|answered|answering|cried|asked)\b[^.?!]{0,80}[,:] \[?[A-Z]/;
const { passages } = buildPassages(verses);
const betweenHits = [];
for (let i = 1; i < passages.length; i++) {
  const from = index.get(passages[i - 1].end.ref);
  const to = index.get(passages[i].start.ref);
  if (verses[from].book !== verses[to].book || to - from > MAX_GAP) continue;
  const range = verses.slice(from, to + 1);
  const text = range.map((v) => v.text).join(' ');
  const start = from === to
    ? nthIndex(text, '}', passages.slice(0, i).filter((p) => p.end.ref === verses[from].ref).length)
    : verses[from].text.lastIndexOf('}');
  const black = text.slice(start + 1, text.indexOf('{', start));
  if (speech.test(black)) betweenHits.push({ range, black: black.trim() });
}
function nthIndex(text, ch, n) {
  let at = -1;
  while (n-- > 0) at = text.indexOf(ch, at + 1);
  return at;
}
const rangeRef = (range) => (range.length === 1 ? range[0].ref : `${range[0].ref} to ${range.at(-1).ref}`);

const edges = verses.filter(isRed).flatMap((v) => [...v.text.matchAll(/\{[^}]*\}/g)].map((m) => ({
  v, opens: m.index > 0, closes: m.index + m[0].length < v.text.length,
}))).filter((s) => s.opens || s.closes);
const edgeVerses = [...new Set(edges.map((s) => s.v))];
const edgeLabel = (v) => {
  const mine = edges.filter((s) => s.v === v);
  return [mine.some((s) => s.opens) && 'opens', mine.some((s) => s.closes) && 'closes'].filter(Boolean).join(' and ');
};

const DISPUTED = ['Acts', '1 Corinthians', '2 Corinthians', 'Revelation'];
const disputed = DISPUTED.map((book) => [book, verses.filter((v) => v.book === book && isRed(v))]);

const counts = [
  ['1a. Narration pattern', narrationHits.length],
  ['1b. Wider narration pattern, not already in 1a', widerHits.length],
  ['2a. "Lord", "Master", "Rabbi" or "Sir" addressed inside a span', addressHits.length],
  [`2b. Someone else speaks between two passages at most ${MAX_GAP} verses apart`, betweenHits.length],
  ['3. Spans that open or close mid-verse', `${edges.length} spans in ${edgeVerses.length} verses (${edges.filter((s) => s.opens).length} open, ${edges.filter((s) => s.closes).length} close)`],
  ...disputed.map(([book, list]) => [`4. Red-letter verses in ${book}`, list.length]),
];

const out = `# Red-letter audit

Generated by scripts/audit-red-letter.js. This is a report only. The script does not
change anything in books/.
Most hits are correct, for example Jesus quoting people in a parable.

## Counts

| Category | Hits |
| --- | --- |
${counts.map(([name, n]) => `| ${name} | ${n} |`).join('\n')}

## Findings

These come from going through the hits in sections 1 and 2, plus pattern searches for odd passage
edges and for unmarked speech in the Gospels. Not every red-letter verse was read, so there may be
more. The list is kept by hand in the script.
${FINDINGS.map(([title, list]) => `\n### ${title}\n\n${list.map(([ref, note]) => `${item(verses[index.get(ref)])}\n  - ${note}`).join('\n')}`).join('\n')}

## 1. Possible narration inside a span

### 1a. Contains "said", "saith" or "answered" followed by "unto/to him/them/her"

${narrationHits.map(item).join('\n')}

### 1b. Contains "Jesus", "he said", "said he" and similar, not already in 1a

${widerHits.map(item).join('\n')}

## 2. Another speaker inside or between red spans

### Passages checked by request

Matthew 16:22-23. Peter's words are unmarked and the span opens at "Get thee behind me". No problem found.

${inRange('Matthew', 16, 22, 23).map(item).join('\n')}

John 6:25-71. The questions from the crowd, the Jews, the disciples and Peter are all unmarked. No problem found.

${inRange('John', 6, 25, 71).map(item).join('\n')}

John 21:15-17. Peter's three replies are unmarked. No problem found.

${inRange('John', 21, 15, 17).map(item).join('\n')}

### 2a. "Lord", "Master", "Rabbi" or "Sir" addressed inside a span

${addressHits.map(item).join('\n')}

### 2b. Someone else speaks between two passages

Only the unmarked text between the two passages is shown.

${betweenHits.map(({ range, black }) => `- ${rangeRef(range)}: ${black}`).join('\n')}

## 3. Spans that open or close mid-verse

${edgeVerses.map((v) => `- ${v.ref} (${edgeLabel(v)}): ${v.text}`).join('\n')}

## 4. Books where publishers disagree
${disputed.map(([book, list]) => `\n### ${book}\n\n${list.map(item).join('\n')}`).join('\n')}
`;

fs.writeFileSync(path.join(ROOT, 'audit', 'red-letter.md'), out);
for (const [name, n] of counts) console.log(`${name}: ${n}`);
