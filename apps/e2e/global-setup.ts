import { execSync } from 'node:child_process';
import path from 'node:path';

// The project root, worked out from this file's own folder (apps/e2e), so the command
// works whichever folder you start Playwright from
const root = path.resolve(import.meta.dirname, '../..');

// Same command the API tests use: reset the test database and load the seed data
export default function globalSetup() {
  execSync('npm run test:db -w apps/api', { cwd: root, stdio: 'inherit' });
}