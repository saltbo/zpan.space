import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

if (process.env.CI === undefined && process.env.WORKERS_CI === undefined && existsSync('.git')) {
	execFileSync('git', ['config', '--local', 'core.hooksPath', '.githooks'], { stdio: 'inherit' });
}
