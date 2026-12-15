// Builds the public version: the project's files with those in store/ laid over them, without
// the parts that only the personal version uses. Writes dist/store/ (to load unpacked) and a zip.
//   node scripts/build-store.mjs
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { crc32, deflateRawSync } from 'node:zlib';

const ROOT = new URL('../', import.meta.url);
const OUT = new URL(`${process.env.STORE_OUT ?? 'dist/store'}/`, ROOT); // STORE_OUT: build elsewhere, for tests
const PARTS = ['newtab.html', 'config', 'css', 'data', 'icons', 'providers', 'src', 'vendor'];
const LEFT_OUT = ['icons/tab.svg'];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const part of PARTS) cpSync(new URL(part, ROOT), new URL(part, OUT), { recursive: true });
for (const file of LEFT_OUT) rmSync(new URL(file, OUT));
// store/listing holds the store's text and images, which do not belong in the package.
cpSync(new URL('store/', ROOT), OUT, { recursive: true, force: true, filter: (src) => !/[\\/]store[\\/]listing([\\/]|$)/.test(src) });
// The personal version borrows Chrome's own tab icon. A public one must not.
const page = new URL('newtab.html', OUT);
const html = readFileSync(page, 'utf8').replace('icons/tab.svg', 'icons/icon48.png').replace('<title>New Tab</title>', '<title>AI Terminal</title>');
writeFileSync(page, html);

const files = readdirSync(OUT, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
  .map((f) => `${f.parentPath}/${f.name}`.replaceAll('\\', '/')).sort();
const base = decodeURIComponent(OUT.pathname).replace(/^\/([a-z]:)/i, '$1');
const entries = files.map((path) => ({ name: path.slice(path.toLowerCase().indexOf(base.toLowerCase()) + base.length).replace(/^\/+/, ''), data: readFileSync(path) }));

// Nothing may mention a source that the public version does not use.
const BANNED = /https?:\/\/[^'"`]*(yahoo\.com|news\.google|bloomberg|dowjones|ft\.com|theglobeandmail|anthropic\.com\/news|nytimes)|innerHTML|\beval\(|new Function/i;
const bad = entries.filter((e) => /\.(js|html|json)$/.test(e.name) && !e.name.startsWith('data/') && BANNED.test(e.data.toString()));
for (const e of bad) console.error(`BANNED TEXT in ${e.name}: ${e.data.toString().match(BANNED)[0]}`);
if (bad.length || !entries.some((e) => e.name === 'manifest.json')) process.exit(1);

/** A plain zip file, so the project needs no packages. */
function zip(list) {
  const parts = [];
  const index = [];
  let at = 0;
  for (const { name, data } of list) {
    const packed = deflateRawSync(data, { level: 9 });
    const title = Buffer.from(name);
    const common = Buffer.alloc(26);
    common.writeUInt16LE(20, 0); common.writeUInt16LE(0x0800, 2); common.writeUInt16LE(8, 4);
    common.writeUInt16LE(0, 6); common.writeUInt16LE(0x5d8e, 8); // a fixed date, so equal input gives an equal file
    common.writeUInt32LE(crc32(data), 10); common.writeUInt32LE(packed.length, 14); common.writeUInt32LE(data.length, 18);
    common.writeUInt16LE(title.length, 22);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(at, 10);
    index.push(Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), common, tail.subarray(0, 14), title);
    parts.push(Buffer.from([0x50, 0x4b, 3, 4]), common, title, packed);
    at += 30 + title.length + packed.length;
  }
  const size = index.reduce((n, b) => n + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(list.length, 8); end.writeUInt16LE(list.length, 10);
  end.writeUInt32LE(size, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, ...index, end]);
}
const { version } = JSON.parse(readFileSync(new URL('manifest.json', OUT)));
const target = new URL(`dist/ai-terminal-store-${version}.zip`, ROOT);
const file = zip(entries);
writeFileSync(target, file);
console.log(`${process.env.STORE_OUT ?? 'dist/store'}: ${entries.length} files\ndist/ai-terminal-store-${version}.zip: ${Math.round(file.length / 1024)} KB`);
