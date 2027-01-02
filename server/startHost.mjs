import { spawn } from 'node:child_process';

const children = [
  spawn(process.execPath, ['server/multiplayerServer.mjs'], { stdio: 'inherit' }),
  spawn(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['vite', '--host', '0.0.0.0', '--port', '5173'],
    { stdio: 'inherit' },
  ),
];

function shutdown() {
  for (const child of children) {
    if (!child.killed) child.kill('SIGTERM');
  }
  setTimeout(() => process.exit(0), 300);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

for (const child of children) {
  child.on('exit', (code) => {
    if (code && code !== 0) {
      shutdown();
    }
  });
}
