// Lossless delivery encoding for the hosted build. Source PNGs and native
// exports remain byte-identical; every converted output must decode to the
// exact same RGBA bytes, including colors beneath fully transparent pixels.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { access, readFile, readdir, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';

const hash = (bytes, algorithm = 'sha256') => createHash(algorithm).update(bytes).digest('hex');
const mib = (bytes) => (bytes / 1024 / 1024).toFixed(2);

async function filesBelow(directory) {
  const files = [];
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, item.name);
    if (item.isDirectory()) files.push(...await filesBelow(file));
    else if (item.isFile()) files.push(file);
  }
  return files;
}

export async function packWebImages(directory = 'dist') {
  const root = path.resolve(directory);
  const webDirectory = path.join(root, '_expo/static/js/web');
  const bundles = (await readdir(webDirectory)).filter((name) => /^index-[a-f0-9]{32}\.js$/.test(name));
  assert.equal(bundles.length, 1, 'Expected one fresh Expo web bundle');
  const oldBundleName = bundles[0];
  const oldBundleFile = path.join(webDirectory, oldBundleName);
  let bundle = await readFile(oldBundleFile, 'utf8');
  assert.ok(!bundle.includes('sourceMappingURL='), 'Do not rewrite a bundle with an external source map');
  const assets = await filesBelow(path.join(root, 'assets'));
  const images = assets.filter((file) => file.endsWith('.png'));
  assert.ok(images.length > 0, 'Run Expo export before web image packaging');
  const untouched = new Map(await Promise.all(assets.filter((file) => !file.endsWith('.png'))
    .map(async (file) => [file, hash(await readFile(file))])));
  const records = [];
  let next = 0, completed = 0;
  async function worker() {
    while (next < images.length) {
      const file = images[next++];
      const input = await readFile(file);
      const metadata = await sharp(input).metadata();
      assert.equal(metadata.depth, 'uchar', 'Web delivery must preserve the original eight-bit channels');
      assert.ok(!metadata.icc && !metadata.exif, 'Profiled images need an explicit color-preserving delivery policy');
      const original = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      const encoded = await sharp(input).webp({ lossless: true, nearLossless: false,
        exact: true, quality: 100, alphaQuality: 100, effort: 4 }).toBuffer();
      const decoded = await sharp(encoded).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      assert.equal(decoded.info.width, original.info.width, file + ': width');
      assert.equal(decoded.info.height, original.info.height, file + ': height');
      assert.equal(decoded.info.channels, 4, file + ': RGBA channels');
      assert.ok(original.data.equals(decoded.data), file + ': lossless RGBA verification failed');
      const originalUri = '/' + path.relative(root, file).split(path.sep).join('/');
      assert.ok(bundle.includes(JSON.stringify(originalUri)), file + ': missing literal asset reference');
      const record = { originalUri, originalBytes: input.length, sourceSha256: hash(input),
        rgbaSha256: hash(original.data), width: original.info.width, height: original.info.height,
        converted: encoded.length < input.length };
      if (record.converted) {
        const name = path.basename(file).replace(/\.[a-f0-9]{32}\.png$/, '');
        assert.notEqual(name, path.basename(file), 'Expected a content-hashed Expo PNG');
        const output = path.join(path.dirname(file), `${name}.${hash(encoded, 'md5')}.webp`);
        await writeFile(output, encoded);
        record.uri = '/' + path.relative(root, output).split(path.sep).join('/');
        record.bytes = encoded.length;
        record.sha256 = hash(encoded);
      } else {
        record.uri = originalUri;
        record.bytes = input.length;
        record.sha256 = record.sourceSha256;
      }
      records.push(record);
      completed += 1;
      if (completed % 16 === 0 || completed === images.length) {
        console.log(`Web image verification: ${completed}/${images.length} pixel-exact`);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, images.length) }, () => worker()));
  for (const record of records.filter(({ converted }) => converted)) {
    bundle = bundle.split(JSON.stringify(record.originalUri)).join(JSON.stringify(record.uri));
  }
  const newBundleName = `index-${hash(bundle, 'md5')}.js`;
  const newBundleFile = path.join(webDirectory, newBundleName);
  await writeFile(newBundleFile, bundle);
  const htmlFile = path.join(root, 'index.html');
  const html = await readFile(htmlFile, 'utf8');
  assert.ok(html.includes(oldBundleName), 'HTML must reference the exported bundle');
  await writeFile(htmlFile, html.split(oldBundleName).join(newBundleName));
  for (const record of records.filter(({ converted }) => converted)) {
    assert.ok(!bundle.includes(JSON.stringify(record.originalUri)), 'No superseded PNG URL can remain');
    await unlink(path.join(root, record.originalUri.slice(1)));
  }
  if (newBundleName !== oldBundleName) await unlink(oldBundleFile);
  const assetUris = new Set([...bundle.matchAll(/"(\/assets\/[^"\r\n]+)"/g)].map((match) => match[1]));
  assert.ok(assetUris.size >= records.length, 'Expected every image in the emitted asset graph');
  for (const uri of assetUris) {
    const target = path.resolve(root, uri.slice(1));
    assert.ok(target.startsWith(root + path.sep), 'Asset must remain inside the web output');
    await access(target);
  }
  for (const [file, digest] of untouched) assert.equal(hash(await readFile(file)), digest,
    'Non-image assets, including audio, must remain byte-identical');
  records.sort((a, b) => a.originalUri.localeCompare(b.originalUri));
  const originalBytes = records.reduce((sum, item) => sum + item.originalBytes, 0);
  const bytes = records.reduce((sum, item) => sum + item.bytes, 0);
  await writeFile(path.join(root, 'image-delivery.json'), JSON.stringify({
    encoding: 'lossless-webp', exactRgbaVerified: true, sourcePngsUnchanged: true,
    encoder: { sharp: sharp.versions.sharp, webp: sharp.versions.webp, effort: 4 },
    originalBytes, bytes, assets: records,
  }, null, 2) + '\n');
  const totalBytes = (await Promise.all((await filesBelow(root)).map(async (file) => (await stat(file)).size)))
    .reduce((sum, value) => sum + value, 0);
  assert.ok(totalBytes < 255 * 1024 * 1024,
    `Hosted output ${mib(totalBytes)} MiB exceeds the safe budget for a 256 MiB publication archive`);
  console.log(`Web delivery: ${records.length} exact RGBA checks; images ${mib(originalBytes)} → ${mib(bytes)} MiB; output ${mib(totalBytes)} MiB`);
  return { totalBytes, images: records.length, converted: records.filter(({ converted }) => converted).length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await packWebImages(process.argv[2]);
}
