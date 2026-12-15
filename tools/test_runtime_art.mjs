// Build-independent guard for the current game's artwork. Walk syntax from
// App.js without importing or executing application code. A barrel re-export
// is a graph edge too: unused legacy components must not keep old art reachable.
//
// Run: node tools/test_runtime_art.mjs
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { parse } = require('@babel/parser');
const traverse = require('@babel/traverse').default;
const root = realpathSync(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
const entry = resolve(root, 'App.js');
const rasterExtensions = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.bmp', '.tif', '.tiff', '.ico']);
const audioExtensions = new Set(['.wav', '.mp3', '.ogg', '.m4a', '.aac', '.flac', '.aif', '.aiff', '.opus']);
const sourceExtensions = new Set(['.js', '.jsx', '.mjs', '.cjs']);
const allowedArtwork = [
  'assets/illustrated/characters/',
  'assets/illustrated/companions-authored/',
  'assets/handheld-world/',
];

const displayPath = (path) => relative(root, path).split(sep).join('/');
const files = new Set();
const rasterFiles = new Set();
const audioFiles = new Set();
const modules = new Set();
const failures = new Map();
const queue = [{ path: entry, from: null }];

function fail(key, message, from) {
  if (!failures.has(key)) failures.set(key, { message, origins: new Set() });
  if (from) failures.get(key).origins.add(from);
}

function resolveLocal(specifier, importer) {
  const base = resolve(dirname(importer), specifier);
  const candidates = [base, `${base}.js`, `${base}.json`, resolve(base, 'index.js'), resolve(base, 'index.json')];
  for (const candidate of candidates) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

function literalString(node) {
  if (node?.type === 'StringLiteral') return node.value;
  if (node?.type === 'TemplateLiteral' && node.expressions.length === 0) return node.quasis[0].value.cooked;
  return null;
}

function enqueue(specifier, importer, line) {
  const from = `${displayPath(importer)}:${line || 1}`;
  // Packages are owned by the dependency graph, not by this artwork manifest.
  if (!specifier.startsWith('.') && !isAbsolute(specifier)) return;
  const target = resolveLocal(specifier, importer);
  if (!target) {
    const missing = resolve(dirname(importer), specifier);
    fail(`missing:${missing}`, `Missing local dependency: ${displayPath(missing)}`, from);
    return;
  }
  queue.push({ path: target, from });
}

function inspectSource(path) {
  let ast;
  try {
    ast = parse(readFileSync(path, 'utf8'), {
      sourceType: 'unambiguous',
      plugins: ['jsx'],
      createImportExpressions: true,
    });
  } catch (error) {
    fail(`parse:${path}`, `Cannot inspect ${displayPath(path)}: ${error.message}`);
    return;
  }
  const edge = (source, node, kind) => {
    const specifier = literalString(source);
    if (specifier == null) {
      fail(`dynamic:${path}:${node.start}`, `Cannot audit non-literal ${kind}: ${displayPath(path)}:${node.loc?.start.line || 1}`);
      return;
    }
    enqueue(specifier, path, node.loc?.start.line);
  };
  traverse(ast, {
    ImportDeclaration({ node }) { edge(node.source, node, 'import'); },
    ExportNamedDeclaration({ node }) { if (node.source) edge(node.source, node, 're-export'); },
    ExportAllDeclaration({ node }) { edge(node.source, node, 're-export'); },
    ImportExpression({ node }) { edge(node.source, node, 'import'); },
    CallExpression(call) {
      const { node } = call;
      // Older Babel parser shapes use a CallExpression for import().
      if (node.callee.type === 'Import') {
        edge(node.arguments[0], node, 'import');
        return;
      }
      const isRequire = node.callee.type === 'Identifier' && node.callee.name === 'require';
      const isResolve = node.callee.type === 'MemberExpression'
        && !node.callee.computed && node.callee.object.type === 'Identifier'
        && node.callee.object.name === 'require' && node.callee.property.name === 'resolve';
      if ((isRequire || isResolve) && !call.scope.getBinding('require')) {
        edge(node.arguments[0], node, 'require');
      }
    },
  });
}

for (let cursor = 0; cursor < queue.length; cursor += 1) {
  const { path, from } = queue[cursor];
  if (!existsSync(path) || !statSync(path).isFile()) {
    fail(`missing:${path}`, `Missing local dependency: ${displayPath(path)}`, from);
    continue;
  }
  const canonical = realpathSync(path);
  const name = displayPath(canonical);
  if (name === '..' || name.startsWith('../')) {
    fail(`outside:${canonical}`, `Local dependency escapes the project: ${canonical}`, from);
    continue;
  }
  const extension = extname(canonical).toLowerCase();
  if (rasterExtensions.has(extension)) {
    rasterFiles.add(canonical);
    const allowed = allowedArtwork.some((prefix) => name.startsWith(prefix));
    const archivedReference = name.startsWith('assets/illustrated/characters/')
      && name.split('/').includes('reference-pre-compact');
    if (!allowed || archivedReference) {
      fail(`old-art:${canonical}`, `Unapproved runtime artwork: ${name}`, from);
    }
  }
  if (files.has(canonical)) continue;
  files.add(canonical);
  if (audioExtensions.has(extension)) { audioFiles.add(canonical); continue; }
  if (sourceExtensions.has(extension)) {
    modules.add(canonical);
    inspectSource(canonical);
  } else if (extension === '.json') {
    modules.add(canonical);
    try { JSON.parse(readFileSync(canonical, 'utf8')); }
    catch (error) { fail(`json:${canonical}`, `Cannot inspect ${name}: ${error.message}`, from); }
  }
}

// Only an explicit refresh may change the release inventory. Python CI also
// checks this file against every image committed anywhere in the repository.
const inventoryPath = resolve(root, 'tools/current-art.json');
if (!failures.size) {
  const inventory = Object.fromEntries([...rasterFiles].sort().map(file =>
    [displayPath(file), createHash('sha256').update(readFileSync(file)).digest('hex')]));
  const data = JSON.stringify(inventory, null, 2) + '\n';
  if (process.argv.includes('--refresh')) writeFileSync(inventoryPath, data);
  else if (readFileSync(inventoryPath, 'utf8') !== data) {
    fail('inventory', 'Runtime image paths or hashes differ from tools/current-art.json. Review changes before using --refresh.');
  }
}

console.log(`Audited App.js graph: ${modules.size} local modules, ${rasterFiles.size} raster assets, ${audioFiles.size} unchanged audio assets.`);
if (failures.size) {
  for (const { message, origins } of failures.values()) {
    console.error(`FAIL ${message}`);
    for (const origin of origins) console.error(`     referenced by ${origin}`);
  }
  console.error(`${failures.size} runtime-art violation${failures.size === 1 ? '' : 's'}; no application code was executed.`);
  process.exitCode = 1;
} else {
  console.log('ok   every reachable raster exists and belongs to the current human, companion, or handheld-world artwork; archived references are unreachable');
}
