// For the specs of the scripts that read git (gitHead.js, generateCardsIfStale.js): throwaway repositories in a
// temporary folder, made with the real git.

import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { gitEnvironment } from '../../../scripts/gitHead';

/** Runs git in `cwd`, as a person whose own settings play no part, and returns what it prints without its last newline. */
export function git(cwd: string, ...args: string[]): string {
    const settings = ['user.name=Spec', 'user.email=spec@example.com', 'commit.gpgsign=false', 'init.defaultBranch=main', 'core.autocrlf=false']
        .flatMap((setting) => ['-c', setting]);
    return execFileSync('git', [...settings, ...args], { cwd, env: gitEnvironment(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trimEnd();
}

/** A new empty temporary folder. */
export function makeTemporaryFolder(): string {
    return fs.mkdtempSync(path.join(os.tmpdir(), 'git-spec-'));
}

export function removeTemporaryFolder(folder: string) {
    fs.rmSync(folder, { recursive: true, force: true, maxRetries: 3 });
}

/** Writes a file, creating its folder. */
export function writeFile(root: string, file: string, content: string) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), content);
}

/** Writes the files and commits them, and returns the new commit. */
export function commitFiles(root: string, files: Record<string, string>, message = 'change'): string {
    for (const [file, content] of Object.entries(files)) {
        writeFile(root, file, content);
    }
    git(root, 'add', '--all');
    git(root, 'commit', '--quiet', '--message', message);
    return git(root, 'rev-parse', 'HEAD');
}

/** A new repository in `folder` with one commit of `files`, and returns that commit. */
export function makeRepository(folder: string, files: Record<string, string>): string {
    fs.mkdirSync(folder, { recursive: true });
    git(folder, 'init', '--quiet');
    return commitFiles(folder, files, 'first');
}
