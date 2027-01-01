// The store never lives in this repository (ADR-0036), however its path is written: as it is, through a
// junction or directory symlink, through Windows' loopback admin share, which realpath leaves as it is,
// and inside any working tree of the repository: the main one or a linked worktree.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, parse } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { useGitDecoy } from '../git-decoy.ts';
import { GIT_FREE_ENV } from '../git-env.ts';
import { refuseInsideRepository } from './guard.ts';

useGitDecoy();

const root = fileURLToPath(new URL('../..', import.meta.url));
const INSIDE = '--store is inside this repository';

// A scratch folder outside the repository, and a fresh one under its gitignored node_modules.
function withFolders(test: (outside: string, inside: string) => void): void {
  const outside = mkdtempSync(join(tmpdir(), 'daily-guard-'));
  mkdirSync(join(root, 'node_modules'), { recursive: true });
  const inside = mkdtempSync(join(root, 'node_modules', '.daily-guard-'));
  try {
    test(outside, inside);
  } finally {
    rmSync(inside, { recursive: true, force: true });
    rmSync(outside, { recursive: true, force: true });
  }
}

// A linked worktree with no files checked out and the repository it belongs to, both in a temporary folder
// removed afterwards (git runs here, in the test; the guard itself reads the records as files). Never a
// worktree of this repository: the tests that run beside this one ask the guard about it, and the guard
// refuses while git has made a worktree's record and not yet written its `gitdir`.
function withWorktree(test: (worktree: string, repository: string) => void): void {
  const parent = mkdtempSync(join(tmpdir(), 'daily-guard-wt-'));
  const worktree = join(parent, 'wt');
  const repository = join(parent, 'repository');
  // No system or user configuration reaches this repository: a runner has none, and a signing key would ask.
  const config = join(parent, 'gitconfig');
  const env = { ...GIT_FREE_ENV, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: config };
  const identity = ['-c', 'user.name=test', '-c', 'user.email=test@example.invalid'];
  const git = (cwd: string, ...args: string[]) =>
    execFileSync('git', [...identity, ...args], { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    writeFileSync(config, '');
    git(parent, 'init', '--quiet', '--initial-branch=main', repository);
    git(repository, 'commit', '--quiet', '--allow-empty', '--message', 'base');
    git(repository, 'worktree', 'add', '--no-checkout', '--detach', worktree, 'HEAD');
    test(worktree, repository);
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
}

/** The working trees git lists for the repository at `cwd`. */
const worktrees = (cwd: string) =>
  execFileSync('git', ['worktree', 'list', '--porcelain'], { cwd, env: GIT_FREE_ENV, encoding: 'utf8' });

describe('refuseInsideRepository', () => {
  it('refuses the repository itself and a folder inside it as written', () => {
    expect(() => refuseInsideRepository(root)).toThrow(INSIDE);
    withFolders((_, inside) => {
      expect(() => refuseInsideRepository(inside)).toThrow(INSIDE);
      expect(() => refuseInsideRepository(join(inside, 'not', 'yet'))).toThrow(INSIDE);
      expect(() => refuseInsideRepository(join(inside, '..', '..', 'tools'))).toThrow(INSIDE);
    });
  });

  it('refuses a folder reached through a junction or directory symlink', () => {
    withFolders((outside, inside) => {
      const link = join(outside, 'link');
      symlinkSync(inside, link, 'junction');
      try {
        expect(() => refuseInsideRepository(link)).toThrow(INSIDE);
        expect(() => refuseInsideRepository(join(link, 'store'))).toThrow(INSIDE);
      } finally {
        // The link itself goes, never what it points at.
        unlinkSync(link);
      }
      expect(existsSync(inside)).toBe(true);
    });
  });

  it.runIf(process.platform === 'win32')('refuses a folder reached through the loopback admin share', (context) => {
    const { root: drive } = parse(root);
    const share = `\\\\localhost\\${drive.slice(0, 1)}$\\`;
    if (!existsSync(share)) context.skip();
    withFolders((outside, inside) => {
      const unc = share + inside.slice(drive.length);
      expect(() => refuseInsideRepository(unc)).toThrow(INSIDE);
      expect(() => refuseInsideRepository(join(unc, 'store'))).toThrow(INSIDE);
      // The share itself is no reason to refuse: a folder outside the repository on it passes.
      const { root: tempDrive } = parse(outside);
      const away = `\\\\localhost\\${tempDrive.slice(0, 1)}$\\${outside.slice(tempDrive.length)}`;
      if (existsSync(away)) expect(() => refuseInsideRepository(away)).not.toThrow();
    });
  });

  it('refuses a folder inside another working tree of the repository, from either side', () => {
    withWorktree((worktree, repository) => {
      const folder = join(repository, 'folder');
      mkdirSync(folder);
      withFolders((outside) => {
        expect(() => refuseInsideRepository(worktree, repository)).toThrow(INSIDE);
        expect(() => refuseInsideRepository(join(worktree, 'closes-store'), repository)).toThrow(INSIDE);
        expect(() => refuseInsideRepository(folder, worktree)).toThrow(INSIDE);
        expect(() => refuseInsideRepository(repository, worktree)).toThrow(INSIDE);
        expect(() => refuseInsideRepository(outside, repository)).not.toThrow();
        expect(() => refuseInsideRepository(outside, worktree)).not.toThrow();
      });
    });
  });

  // Compared by the test's own folder name: other sessions add and remove worktrees of this repository meanwhile.
  it('leaves the worktree list of this repository alone', () => {
    withWorktree((worktree, repository) => {
      const name = basename(dirname(worktree));
      expect(worktrees(root)).not.toContain(name);
      expect(worktrees(repository)).toContain(name);
    });
  });

  it('lets an outside folder pass while a listed worktree has lost its folder', () => {
    withWorktree((worktree, repository) => {
      const folder = join(repository, 'folder');
      mkdirSync(folder);
      rmSync(worktree, { recursive: true, force: true });
      withFolders((outside) => {
        expect(() => refuseInsideRepository(outside, repository)).not.toThrow();
        expect(() => refuseInsideRepository(folder, repository)).toThrow(INSIDE);
      });
    });
  });

  it('refuses when the checkout has no readable git records', () => {
    withFolders((outside) => {
      expect(() => refuseInsideRepository(join(outside, 'store'), join(outside, 'missing'))).toThrow(INSIDE);
      const plain = join(outside, 'plain');
      mkdirSync(plain);
      const away = mkdtempSync(join(tmpdir(), 'daily-guard-away-'));
      try {
        expect(() => refuseInsideRepository(away, plain)).toThrow(INSIDE);
      } finally {
        rmSync(away, { recursive: true, force: true });
      }
    });
  });

  it('lets a folder outside the repository pass, existing or not', () => {
    withFolders((outside) => {
      expect(() => refuseInsideRepository(outside)).not.toThrow();
      expect(() => refuseInsideRepository(join(outside, 'not', 'yet'))).not.toThrow();
      const file = join(outside, 'file');
      writeFileSync(file, '');
      expect(() => refuseInsideRepository(file)).not.toThrow();
    });
  });
});
