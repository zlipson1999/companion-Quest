// The managed preview runner passes Vite-compatible host/port flags. Translate
// that contract to Expo without starting a competing server or changing ports.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
const require = createRequire(import.meta.url);
const args = process.argv.slice(2);
const index = args.lastIndexOf('--port');
const port = index >= 0 ? args[index + 1] : (process.env.PORT || '4173');
if (!/^\d{2,5}$/.test(port)) throw new Error('Invalid preview port');
const child = spawn(process.execPath, [require.resolve('expo/bin/cli'), 'start', '--web', '--localhost', '--port', port], {
  stdio: 'inherit', env: { ...process.env, CQ_WEB_BASE_URL: '', EXPO_NO_TELEMETRY: '1', CI: 'false' },
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', (code) => process.exit(code || 0));
