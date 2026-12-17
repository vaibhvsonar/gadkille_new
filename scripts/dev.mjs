import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const backendDir = path.join(rootDir, 'gadkille-project', 'fastapi-backend');
const frontendDir = path.join(rootDir, 'gadkille-project', 'gadkille-vite');
const viteCli = path.join(frontendDir, 'node_modules', 'vite', 'bin', 'vite.js');

if (!existsSync(viteCli)) {
  console.error('Frontend dependencies are missing. Run npm install in gadkille-project/gadkille-vite first.');
  process.exit(1);
}

const venvPython = path.join(
  backendDir,
  'venv',
  process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python'
);
const python = process.env.PYTHON || (existsSync(venvPython) ? venvPython : process.platform === 'win32' ? 'python' : 'python3');
const services = [
  {
    name: 'FastAPI',
    command: python,
    args: ['-m', 'uvicorn', 'main:app', '--reload', '--port', '8000'],
    cwd: backendDir,
  },
  {
    name: 'Vite',
    command: process.execPath,
    args: [viteCli, '--port', '3000'],
    cwd: frontendDir,
  },
];

const children = [];
let stopping = false;

function stop(exitCode) {
  if (stopping) return;
  stopping = true;
  process.exitCode = exitCode;
  for (const { child } of children) {
    if (child.exitCode === null && child.signalCode === null) child.kill();
  }
}

for (const service of services) {
  const child = spawn(service.command, service.args, {
    cwd: service.cwd,
    stdio: 'inherit',
  });
  children.push({ child, name: service.name });

  child.on('error', error => {
    console.error(`${service.name} failed to start: ${error.message}`);
    stop(1);
  });

  child.on('exit', (code, signal) => {
    if (stopping) return;
    if (signal) {
      console.error(`${service.name} stopped with signal ${signal}.`);
    } else if (code !== 0) {
      console.error(`${service.name} exited with code ${code}.`);
    }
    stop(code ?? 1);
  });
}

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
