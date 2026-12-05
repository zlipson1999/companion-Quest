// A root-mounted production web build for standalone hosting. The separate
// build:web command retains app.json's GitHub Pages subpath by default.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { rm } from 'node:fs/promises';
import { packWebImages } from './pack-web-images.mjs';
const require = createRequire(import.meta.url);
await rm('dist', { recursive: true, force: true });
const child = spawn(process.execPath, [require.resolve('expo/bin/cli'), 'export', '--platform', 'web', '--output-dir', 'dist'], {
  stdio: 'inherit', env: { ...process.env, CQ_WEB_BASE_URL: '', EXPO_NO_TELEMETRY: '1', CI: '1' },
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
const [code, signal] = await once(child, 'exit');
if (code !== 0 || signal) process.exit(code || 1);
await packWebImages('dist');
