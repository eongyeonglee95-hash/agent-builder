import { readFileSync, existsSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const sharedRoot = dirname(fileURLToPath(import.meta.url));

/** Process environment > agent .env.local > agent .env > shared .env.local. */
export function agentEnvironment(agentDirectory = process.cwd(), inherited = process.env) {
  const values = {};
  for (const filename of [resolve(sharedRoot, '.env.local'), resolve(agentDirectory, '.env'), resolve(agentDirectory, '.env.local')]) {
    if (existsSync(filename)) Object.assign(values, parseEnv(readFileSync(filename, 'utf8')));
  }
  return { ...values, ...inherited };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, ...args] = process.argv.slice(2);
  if (!command) {
    console.error('Usage: node ../with-env.mjs <command> [arguments...]');
    process.exitCode = 1;
  } else {
    const child = spawn(command, args, { env: agentEnvironment(), stdio: 'inherit', shell: false });
    for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
    child.on('error', () => { console.error('Could not start the requested command.'); process.exitCode = 1; });
    child.on('exit', (code, signal) => { process.exitCode = code ?? (signal === 'SIGINT' ? 130 : 1); });
  }
}
