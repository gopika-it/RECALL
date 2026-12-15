import { spawn } from 'node:child_process';

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const children = [
  spawn(npmCommand, ['run', 'dev', '--prefix', 'frontend'], { stdio: 'inherit' }),
  spawn(npmCommand, ['run', 'dev', '--prefix', 'backend'], { stdio: 'inherit' }),
];

const stopChildren = () => {
  for (const child of children) {
    if (!child.killed) child.kill();
  }
};

process.on('SIGINT', () => {
  stopChildren();
  process.exit(130);
});

process.on('SIGTERM', () => {
  stopChildren();
  process.exit(143);
});
