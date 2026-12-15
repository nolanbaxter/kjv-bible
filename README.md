# kjv-bible

This is the King James Version of the Bible as JSON, split into a file for each book. The text is the Pure Cambridge Edition. Italics and red letter are marked inline in the verse text.

## Layout

The 66 book files are in `books/`. Tooling never modifies them. Scripts, the reference text, the audit report and generated data all live outside that folder.

The book files used to be in the repo root. Old raw links to them will no longer resolve, so add `books/` to the path.

Filenames are lowercase with underscores, and numbered books start with the number. Some examples are `genesis.json`, `1_samuel.json` and `song_of_solomon.json`.

## Format

Each file is an object with a `book` field and a `chapters` field:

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

Chapter and verse keys are strings:

```js
const book = require('./books/jude.json');
const verse = book.chapters['1']['3'];
```

If you need them in numeric order, sort them as numbers:

```js
Object.keys(book.chapters).sort((a, b) => a - b)
```

Files are UTF-8. Apostrophes are the curly kind (`’`), so searching for `'` won't find them.

## Markup

### Italics: `[ ]`

Square brackets mark words the translators added that have no direct equivalent in the source manuscripts. Printed editions set these in italics.

> Then saith he unto his disciples, The harvest truly `[is]` plenteous, but the labourers `[are]` few;

### Red letter: `{ }`

Curly braces mark the words of Jesus.

> And Jesus answering said unto him, `{`Suffer `[it to be so]` now: for thus it becometh us to fulfil all righteousness.`}` Then he suffered him.

Red letter appears in Matthew, Mark, Luke, John, Acts, 1 Corinthians, 2 Corinthians and Revelation.

A span never crosses a verse boundary. If Jesus is still speaking at the end of a verse, the span closes there and a new one opens at the start of the next verse. Spans never nest, and every verse starts and ends outside of one. This means you can color any verse without looking at the verses around it:

```js
const book = require('./books/john.json');
let red = false;
for (const ch of book.chapters['3']['16']) {
  if (ch === '{') { red = true; continue; }
  if (ch === '}') { red = false; continue; }
  emit(ch, red);
}
```

Because spans stop at every verse, they don't tell you where a longer stretch of speech starts or ends. Use `red_letter_passages.json` for that.

## Using it without cloning

The files are available through jsDelivr:

```js
const res = await fetch('https://cdn.jsdelivr.net/gh/nolanbaxter/kjv-bible/books/john.json');
const john = await res.json();
console.log(john.chapters['3']['16']);
```

To pin a version, put a tag or commit hash after the repo name, as in `kjv-bible@<commit>`.

## Python

This prints a chapter with the markup removed:

```python
import json
import re

with open("books/john.json", encoding="utf-8") as f:
    john = json.load(f)

chapter = john["chapters"]["3"]
for number in sorted(chapter, key=int):
    print(number, re.sub(r"[\[\]{}]", "", chapter[number]))
```

## Counts

These come from `scripts/validate.js`.

| | |
| --- | --- |
| Books | 66 |
| Chapters | 1,189 |
| Verses | 31,102 |
| Verses with red letter | 2,031 |
| Red-letter spans | 2,040 |
| Red-letter passages | 642 |

## red_letter_passages.json

Each entry is one unbroken stretch of Jesus' words, with its exact start and end. It can be part of a single verse or run across many verses and chapters, but never across books. This one is the Sermon on the Mount:

```json
{"start":{"ref":"Matthew 5:3","offset":0},"end":{"ref":"Matthew 7:27","offset":133},"verses":107}
```

Offsets are character positions in the verse text after all `{ }` and `[ ]` characters are removed. The start is inclusive and the end is exclusive, so they work directly with `slice` in JavaScript or Python. `start.offset` applies to the verse in `start.ref`, and `end.offset` applies to the verse in `end.ref`. Every verse in between is red from beginning to end. `verses` counts all the verses the passage touches, including partial ones.

A passage ends when any text that isn't red appears. If two sayings are back to back with no narration between them, they show up as one passage.

To rebuild the file, run `node scripts/build-red-letter-passages.js`.

## Where the text comes from

The text and italics are the Pure Cambridge Edition from [openbible.com](https://openbible.com/textfiles/kjv.txt), text courtesy of [BibleProtector.com](https://www.BibleProtector.com). An unmodified copy of that file is in `reference/pce-openbible.txt`.

I marked the red letter by hand, passage by passage, then split it into per-verse spans with a script. `red_letter_passages.json` is regenerated from those spans. It is not the original passage data.

The Pure Cambridge Edition is the Cambridge text, and printings based on the Oxford text differ from it in a few places. For example, Ruth 3:15 says "she went into the city" here and "he went into the city" in Oxford-based printings.

Publishers don't all agree on what should be red, especially in Acts and Revelation. `audit/red-letter.md` lists the spans worth a second look and the mistakes fixed so far.

## Validation

`node scripts/validate.js` has no dependencies, and CI runs it on every push and pull request. It checks that:

- the files in `books/` match the SHA-256 hashes in `books.sha256`
- no books, chapters or verses are missing or extra
- `{ }` and `[ ]` are balanced and never nested within each verse
- the text matches `reference/pce-openbible.txt` exactly once the `{ }` characters are removed
- rebuilding `red_letter_passages.json` gives the same file, and applying it to the plain text puts every `{ }` back where it was

You can also check the hashes alone with `sha256sum -c books.sha256`.

## Reporting a mistake

If a verse has the wrong red letter, italics or wording, please [open an issue](https://github.com/nolanbaxter/kjv-bible/issues/new?template=mistake.yml). The form asks for the verse, what it should be, and which Bible you checked it against.

## License

The KJV text is in the public domain in the United States. The source text is public domain / CC0 according to openbible.com.

The markup and JSON formatting in this repository are dedicated to the public domain under [CC0 1.0](LICENSE). You can use them for anything, including commercial apps, and no attribution is required.
