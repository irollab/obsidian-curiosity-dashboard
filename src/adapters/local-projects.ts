import type { App } from 'obsidian';

export interface Project {
  path: string;
  git: boolean;
}

export interface GitStatus {
  branch: string;
  staged: number;
  modified: number;
  untracked: number;
  conflicts: number;
  tracking: { ahead: number; behind: number } | null;
}

export type Inspection = GitStatus | 'missing' | 'notRepo' | 'noGit' | 'failed';

export interface ProjectAccess {
  list(): Project[];
  store(projects: Project[]): void;
  resolve(path: string): Promise<string>;
  open(path: string): Promise<void>;
  inspect(path: string): Promise<Inspection>;
}

const KEY = 'curiosity-dashboard:projects:v1';

// Porcelain v2 with -z keeps filenames (including newlines) out of the status fields.
export function parseGitStatus(output: string): GitStatus {
  const status: GitStatus = {
    branch: '', staged: 0, modified: 0, untracked: 0, conflicts: 0, tracking: null,
  };
  let oid = '';
  const entries = output.split('\0');
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i]!;
    if (entry.startsWith('# branch.head ')) status.branch = entry.slice(14);
    else if (entry.startsWith('# branch.oid ')) oid = entry.slice(13);
    else if (entry.startsWith('# branch.ab ')) {
      const parts = /^# branch\.ab \+(\d+) -(\d+)$/.exec(entry);
      if (parts) status.tracking = { ahead: Number(parts[1]), behind: Number(parts[2]) };
    } else if (entry.startsWith('? ')) status.untracked++;
    else if (entry.startsWith('u ')) status.conflicts++;
    else if (entry.startsWith('1 ') || entry.startsWith('2 ')) {
      if (entry[2] !== '.') status.staged++;
      if (entry[3] !== '.') status.modified++;
      if (entry[0] === '2') i++; // original rename path
    }
  }
  if (!status.branch) throw new Error('Missing Git branch header');
  if (status.branch === '(detached)') status.branch = 'HEAD · ' + oid.slice(0, 8);
  return status;
}

// Keep native dependencies lazy so loading the plugin on mobile needs no Node or Electron.
export async function resolveDirectory(input: string): Promise<string> {
  const fs = require('node:fs/promises') as typeof import('node:fs/promises');
  const path = require('node:path') as typeof import('node:path');
  if (!path.isAbsolute(input) || input.includes('\0') || /^[\\/]{2}/.test(input)) {
    throw new Error('Expected a local absolute path');
  }
  const resolved = await fs.realpath(input);
  if (!(await fs.stat(resolved)).isDirectory()) throw new Error('Expected a directory');
  return resolved;
}

export async function inspectProject(path: string): Promise<Inspection> {
  const fs = require('node:fs/promises') as typeof import('node:fs/promises');
  const { join } = require('node:path') as typeof import('node:path');
  // Never walk up to an unrelated parent repository or follow a replaced folder.
  if (await resolveDirectory(path).catch(() => null) !== path) return 'missing';
  try {
    const marker = await fs.lstat(join(path, '.git'));
    if (!marker.isDirectory() && !marker.isFile()) return 'notRepo';
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'ENOENT' ? 'notRepo' : 'failed';
  }
  const { execFile } = require('node:child_process') as typeof import('node:child_process');
  const { promisify } = require('node:util') as typeof import('node:util');
  const env = { ...process.env };
  for (const key of Object.keys(env)) if (key.startsWith('GIT_')) delete env[key];
  try {
    const { stdout } = await promisify(execFile)('git', [
      '--no-optional-locks', '-c', 'core.fsmonitor=false', 'status', '--porcelain=v2', '-z',
      '--branch', '--ignore-submodules=all', '--untracked-files=normal',
    ], {
      cwd: path, shell: false, windowsHide: true, timeout: 8000, maxBuffer: 4 * 1024 * 1024,
      env: { ...env, GIT_TERMINAL_PROMPT: '0', GIT_NO_LAZY_FETCH: '1' },
    });
    return parseGitStatus(stdout);
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'ENOENT' ? 'noGit' : 'failed';
  }
}

export function localProjects(app: App): ProjectAccess {
  return {
    list() {
      const items: unknown = app.loadLocalStorage(KEY);
      if (!Array.isArray(items)) return [];
      return items.filter(item => item && typeof item.path === 'string' && typeof item.git === 'boolean');
    },
    store: items => app.saveLocalStorage(KEY, items),
    resolve: resolveDirectory,
    inspect: inspectProject,
    async open(path) {
      if (await resolveDirectory(path) !== path) throw new Error('Directory changed');
      const { shell } = require('electron') as { shell: { openPath(path: string): Promise<string> } };
      const error = await shell.openPath(path);
      if (error) throw new Error(error);
    },
  };
}
