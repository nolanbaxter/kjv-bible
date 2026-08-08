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

Text uses square brackets `[ ]` around words supplied by the translators (as in printed KJV
editions, where they appear in italics), and typographic apostrophes (`’`). Files are UTF-8.

## License

The KJV text is in the public domain in the United States.
