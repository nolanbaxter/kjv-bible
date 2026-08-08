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

**A red-letter span can stay open across verse boundaries.** The `{` appears where Jesus starts
speaking and the matching `}` where he stops — intervening verses carry no braces at all, even
though every word in them is red letter. In John 3, the span opens at verse 5 and does not close
until verse 8; verses 6 and 7 are unmarked. So a verse's color is not decidable from that verse
alone — carry the open/closed state as you walk a chapter in order:

```js
let red = false;
for (const text of Object.values(book.chapters['3'])) {
  for (const ch of text) {
    if (ch === '{') { red = true; continue; }
    if (ch === '}') { red = false; continue; }
    emit(ch, red);
  }
}
```

Two guarantees that keep this simple: spans never nest, and no span crosses a chapter boundary.
Every chapter begins closed, so you can render any chapter standalone without scanning what came
before it. Corpus-wide the braces balance exactly — 645 open, 645 close.

## License

The KJV text is in the public domain in the United States.
