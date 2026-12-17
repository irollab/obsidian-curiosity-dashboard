import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, it } from 'vitest';

import { inspectProject, parseGitStatus, resolveDirectory } from '@/adapters/local-projects';

it('parses branch tracking, conflicts and renames without counting status-like file names', () => {
  expect(parseGitStatus([
    '# branch.oid abcdef012345', '# branch.head feature/demo', '# branch.ab +12 -2',
    '2 R. N... 100644 100644 100644 a b R100 new', '? old', '1 .M file',
    'u UU file', '? new\n1 M. path', '',
  ].join('\0'))).toEqual({
    branch: 'feature/demo', staged: 1, modified: 1, conflicts: 1, untracked: 1,
    tracking: { ahead: 12, behind: 2 },
  });
  expect(parseGitStatus('# branch.oid 12345678abcd\0# branch.head (detached)\0').branch)
    .toBe('HEAD · 12345678');
  expect(() => parseGitStatus('')).toThrow();
});

it('checks only a selected repository root and preserves staged and unstaged edits', async () => {
  const dir = await realpath(await mkdtemp(join(tmpdir(), 'curiosity git & 测试-')));
  try {
    const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' });
    await expect(resolveDirectory('../')).rejects.toThrow();
    await expect(resolveDirectory('https://example.org')).rejects.toThrow();
    expect(await inspectProject(dir)).toBe('notRepo');
    git('init', '--quiet', '--initial-branch=main');
    expect(await inspectProject(dir)).toMatchObject({
      branch: 'main', staged: 0, modified: 0, untracked: 0, tracking: null,
    });
    const file = join(dir, 'scene.txt');
    await writeFile(file, 'first');
    git('add', 'scene.txt');
    await writeFile(file, 'second');
    await writeFile(join(dir, 'notes.md'), 'untracked');
    const sub = join(dir, 'sub');
    await mkdir(sub);
    await expect(resolveDirectory(file)).rejects.toThrow();
    expect(await inspectProject(sub)).toBe('notRepo');
    expect(await inspectProject(join(dir, 'absent'))).toBe('missing');
    const before = git('status', '--porcelain');
    expect(await inspectProject(dir)).toMatchObject({ staged: 1, modified: 1, untracked: 1 });
    expect(git('status', '--porcelain')).toBe(before);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
