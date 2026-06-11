/**
 * Acquire the System Under Test (Library Management System) into ./sut.
 *
 * Clones the SUT repository if it is not already present, then installs its
 * dependencies. Seeding and starting are handled by separate npm scripts so the
 * database can be reset independently before each test session.
 *
 * Usage:  node scripts/setup-sut.mjs
 * Override the source with the SUT_REPO env var if needed.
 */
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const SUT_DIR = join(ROOT, 'sut');
const SUT_REPO =
  process.env.SUT_REPO ||
  'https://github.com/horvathkevin/FHB-MCCE-Library-Management-System-Student.git';

function run(cmd, cwd = ROOT) {
  console.log(`\n$ ${cmd}`);
  execSync(cmd, { cwd, stdio: 'inherit' });
}

if (existsSync(SUT_DIR)) {
  console.log('SUT already present at ./sut — skipping clone.');
} else {
  run(`git clone --depth 1 ${SUT_REPO} sut`);
}

run('npm install', SUT_DIR);
console.log('\nSUT ready. Next: `npm run sut:start` (seeds + starts on http://localhost:3000).');
