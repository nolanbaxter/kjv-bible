# kjv-bible

The complete King James Version Bible as JSON — one file per book, 66 files.

## Format

Each file is a single object keyed by book name and chapters, with verses as string values:

```json
{
  "book": "Jude",
  "chapters": {
    "1": {
      "1": "Jude, the servant of Jesus Christ, and brother of James, ...",
      "2": "Mercy unto you, and peace, and love, be multiplied."
    }
  }
}
```

Chapter and verse numbers are strings, so iterate with care if you need numeric ordering:

```js
const book = require('./jude.json');
const verse = book.chapters['1']['3'];
```

Filenames are lowercase with underscores, numbered books prefixed with the number:
`genesis.json`, `1_samuel.json`, `song_of_solomon.json`, `revelation.json`.

## Inline markup

Verse text carries two kinds of inline markup. Files are UTF-8, and apostrophes are
typographic (`’`).

### `[ ]` — translator-supplied words

Words with no direct equivalent in the source manuscripts, added by the translators for sense.
Printed KJV editions set these in italics.

> Then saith he unto his disciples, The harvest truly `[is]` plenteous, but the labourers
> `[are]` few;

### `{ }` — red letter

Words spoken by Jesus, set in red in red-letter editions.

> And Jesus answering said unto him, `{`Suffer `[it to be so]` now: for thus it becometh us to
> fulfil all righteousness.`}` Then he suffered him.

Present in 8 books: Matthew, Mark, Luke, John, Acts, 1 Corinthians, 2 Corinthians, Revelation.
2,029 verses contain red-letter text.

**Spans are per verse — every verse is self-contained.** A span never crosses a verse boundary.
When a saying continues past the end of a verse, the span closes at the end of that verse and
reopens at the start of the next. So a verse's coloring is fully decidable from that verse alone,
with no state carried in from anything before it:

```js
let red = false;
for (const ch of book.chapters['3']['6']) {
  if (ch === '{') { red = true; continue; }
  if (ch === '}') { red = false; continue; }
  emit(ch, red);
}
```

That means you can render, search, cache, or serve any single verse in isolation and get the
right colors — no need to re-walk the chapter from verse 1.

Three guarantees keep this simple: spans never nest, every verse begins closed, and every verse
ends closed. Corpus-wide the braces balance exactly — 2,037 open, 2,037 close — and they balance
within every individual verse too.

A span carries no information about where one continuous saying begins or ends. Consecutive
red-letter verses may be one unbroken discourse or several separate sayings; the markup does not
distinguish them.

## License

The KJV text is in the public domain in the United States.

The markup and JSON formatting in this repository are dedicated to the public domain under
[CC0 1.0](LICENSE). Use them for anything, including commercial apps. No attribution required.
