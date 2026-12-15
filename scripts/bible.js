// Shared read-only access to books/. Nothing in scripts/ writes to that folder.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

const BOOKS = `Genesis,Exodus,Leviticus,Numbers,Deuteronomy,Joshua,Judges,Ruth,1 Samuel,2 Samuel,
1 Kings,2 Kings,1 Chronicles,2 Chronicles,Ezra,Nehemiah,Esther,Job,Psalms,Proverbs,Ecclesiastes,
Song of Solomon,Isaiah,Jeremiah,Lamentations,Ezekiel,Daniel,Hosea,Joel,Amos,Obadiah,Jonah,Micah,
Nahum,Habakkuk,Zephaniah,Haggai,Zechariah,Malachi,Matthew,Mark,Luke,John,Acts,Romans,
1 Corinthians,2 Corinthians,Galatians,Ephesians,Philippians,Colossians,1 Thessalonians,
2 Thessalonians,1 Timothy,2 Timothy,Titus,Philemon,Hebrews,James,1 Peter,2 Peter,1 John,2 John,
3 John,Jude,Revelation`.split(/,\s*/);

const fileFor = (book) => `${book.toLowerCase().replace(/ /g, '_')}.json`;
const numeric = (obj) => Object.keys(obj).sort((a, b) => a - b);

// Every verse in canonical order: { book, chapter, verse, ref, text }
function loadVerses() {
  return BOOKS.flatMap((name) => {
    const file = path.join(ROOT, 'books', fileFor(name));
    const { book, chapters } = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (book !== name) throw new Error(`${file}: book field is "${book}", expected "${name}"`);
    return numeric(chapters).flatMap((chapter) =>
      numeric(chapters[chapter]).map((verse) => ({
        book, chapter, verse, ref: `${book} ${chapter}:${verse}`, text: chapters[chapter][verse],
      })));
  });
}

module.exports = { ROOT, BOOKS, fileFor, loadVerses };
