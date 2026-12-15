// Pack all of a single-entry Expo web export into a portable practice edition.
// Usage: node package-review.mjs <Expo output> <destination.html> [lossless-cache]
// The optional cache is a previous tools/pack-web-images.mjs output. Only
// delivery encodings verified against both source and encoded SHA-256 are reused.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, open, readFile, rename, rm } from 'node:fs/promises';
import { Script } from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const input = path.resolve(process.argv[2] || 'dist');
const output = path.resolve(process.argv[3] || 'Companion_Quest.html');
const cache = path.resolve(process.argv[4] && process.argv[4] !== '--probe' ? process.argv[4] : path.join(here, '../dist'));
const probe = process.argv.includes('--probe');
const digest = value => createHash('sha256').update(value).digest('hex');
const mib = n => (n / 1048576).toFixed(2) + ' MiB';
const mime = {
  '.webp': 'image/webp', '.png': 'image/png', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.otf': 'font/otf',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.gif': 'image/gif',
};
function below(root, name) {
  const file = path.resolve(root, name);
  assert(file.startsWith(root + path.sep), 'Invalid path in web export');
  return file;
}

assert(output.endsWith('.html') && output !== path.join(input, 'index.html'));
const page = await readFile(path.join(input, 'index.html'), 'utf8');
const [entry] = page.matchAll(/<script\b[^>]*\bsrc="([^"]*?)(_expo\/static\/js\/web\/index-[0-9a-f]+\.js)"[^>]*><\/script>/g);
assert(entry && (page.match(/<script\b/g) || []).length === 1, 'Expected one Expo web application bundle');
const [, base, scriptFile] = entry;
const app = await readFile(below(input, scriptFile), 'utf8');
assert(probe || app.includes('__CQ_SUNKIST__'), 'Rebuild with the isolated __CQ_SUNKIST__ entry first');
// Use the bundle as the authority. An export directory can temporarily contain
// both PNGs and equivalent WebPs during delivery packaging.
const literal = /"([^"\n\r\\]+?\.[a-f0-9]{32}\.[\w]+)"/g;
const files = [...new Set([...app.matchAll(literal)]
  .map(([, ref]) => ref).filter(ref => ref.startsWith(base + 'assets/'))
  .map(ref => ref.slice(base.length)))].sort();
assert(files.length > 0);
const assetIndex = new Map(files.map((name, i) => [base + name, i]));
const linked = new Set();
const code = app.replace(literal, (original, ref) => {
  if (!assetIndex.has(ref)) return original;
  linked.add(ref);
  return 'window.__cqMedia[' + assetIndex.get(ref) + ']';
});
const unmatched = [...assetIndex.keys()].filter(file => !linked.has(file));
assert(!unmatched.length, 'Unlinked web asset: ' + unmatched.slice(0, 5).join(', '));
assert(!code.includes('"' + base + 'assets/'), 'Some runtime references were not embedded');
assert(!/<\/script\b/i.test(code), 'The JS file must not contain a literal HTML script terminator');
new Script(code); // syntax validation, no execution
let cacheRecords = new Map();
try {
  const index = JSON.parse(await readFile(path.join(cache, 'image-delivery.json'), 'utf8'));
  if (index.exactRgbaVerified && index.encoding === 'lossless-webp') {
    cacheRecords = new Map(index.assets.filter(a => a.converted).map(a => [a.sourceSha256, a]));
  }
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const selected = new Map();
let fromCache = 0;
async function asset(name) {
  const original = await readFile(below(input, name));
  const hash = digest(original);
  const index = cacheRecords.get(hash);
  if (index && name.endsWith('.png') && index.uri.endsWith('.webp')) {
    const bytes = await readFile(below(cache, index.uri.slice(1)));
    assert.equal(digest(bytes), index.sha256, 'Invalid delivery encoding for ' + name);
    fromCache++;
    return { bytes, type: mime['.webp'], hash };
  }
  const type = mime[path.extname(name).toLowerCase()];
  assert(type, 'Unknown web asset type: ' + name);
  return { bytes: original, type, hash };
}

// The HTML parser consumes a separate inert block per file. The next inline
// script releases that block immediately, so no giant base64 JS string is
// compiled or retained. Browsers decode and rasterize the actual images on
// demand when a scene first uses the shared object URL.
const start = `
<section id="cq-load" role="status">
  <div><strong>Companion Quest</strong><span id="cq-status">Preparing Sunkist Lane…</span>
  <progress id="cq-progress" value="0" max="${files.length}"></progress></div>
</section>
<script>
window.__CQ_SUNKIST__ = true;
window.__cqMedia = [];
window.__cqRead = function(index, mime, length) {
  const loader = document.currentScript;
  const source = loader.previousElementSibling;
  const text = source.textContent;
  source.remove();
  const parts = [];
  if (Uint8Array.fromBase64) parts.push(Uint8Array.fromBase64(text));
  else {
    for (let pos=0; pos<text.length; pos+=131072) {
      const block = atob(text.slice(pos,pos+131072));
      const bytes = new Uint8Array(block.length);
      for (let i=0; i<bytes.length; i++) bytes[i]=block.charCodeAt(i);
      parts.push(bytes);
    }
  }
  const file = new Blob(parts, { type: mime });
  if (file.size !== length) throw Error('Incomplete embedded file ' + index);
  window.__cqMedia[index] = URL.createObjectURL(file);
  document.getElementById('cq-progress').value=index+1;
  loader.remove();
};
</script>
`;
const styles = `
<link rel="icon" href="data:,">
<style>
body{margin:0;background:#102c27;color:#ffedc0;font:16px system-ui}
#cq-load{position:fixed;inset:0;background:#102c27;display:grid;place-items:center;text-align:center;z-index:1000000}
#cq-load strong,#cq-load span{display:block}
#cq-load strong{font:700 clamp(22px,6vw,42px) Georgia,serif;color:#ffe3a6;letter-spacing:.01em}
#cq-load span{margin:16px 0 10px;color:#dce9cf}#cq-load progress{width:min(280px,72vw);height:10px;accent-color:#edba61}
</style></head>`;
const prefix = page.slice(0, entry.index).replace('</head>', styles)
  .replace('<title>Companion Quest</title>', '<title>Companion Quest · Sunkist Lane</title>')
  .replace('You need to enable JavaScript to run this app.', 'Open this file in a browser with JavaScript enabled to play.')
  + start;
const loadScript = `
if(window.__cqMedia.filter(Boolean).length!==${files.length}){
  document.getElementById('cq-status').textContent='The game file is incomplete. Download it again to play.';
  throw Error('The portable media set is incomplete.');
}
delete window.__cqRead;
document.getElementById('cq-load').remove();
`;
const end = '<script>\n' + loadScript + (probe ? 'window.__cqProbeComplete=true;' : code) + '\n</script>\n' +
  page.slice(entry.index + entry[0].length);
new Script(start.split('<script>')[1].split('</script>')[0]);
new Script(loadScript);
await mkdir(path.dirname(output), { recursive: true });
const partial = output + '.partial-' + process.pid;
const handle = await open(partial, 'wx');
let encoded = 0;
try {
  await handle.writeFile(prefix);
  for (const [i, name] of files.entries()) {
    const { bytes, type, hash } = await asset(name);
    if (selected.has(hash)) {
      await handle.writeFile('<script>window.__cqMedia[' + i + ']=window.__cqMedia[' + selected.get(hash) + ']</script>\n');
    } else {
      selected.set(hash, i);
      const encodedData = bytes.toString('base64');
      await handle.writeFile('<script type="application/octet-stream">' + encodedData +
        '</script><script>window.__cqRead(' + i + ',"' + type + '",' + bytes.length + ')</script>\n');
      encoded += bytes.length;
    }
  }
  await handle.writeFile(end);
  const { size } = await handle.stat();
  await handle.close();
  await rename(partial, output);
  console.log(files.length, 'linked assets,', selected.size, 'distinct,', fromCache, 'pixel-verified cached encodings.');
  console.log(mib(encoded), 'of embedded media,', mib(size), 'total.', probe ? 'Loader probe only.' : 'Full Expo runtime.');
  console.log(output);
} catch (error) {
  await handle.close();
  await rm(partial, { force: true });
  throw error;
}
