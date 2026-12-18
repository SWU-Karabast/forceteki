import fs from 'fs';
import path from 'path';
import { gitOutput, headCommit, readHeadCommitFromFiles } from '../../../scripts/gitHead';
import { commitFiles, git, makeRepository, makeTemporaryFolder, removeTemporaryFolder } from './gitRepository';

describe('gitHead', function() {
    let folder: string;
    let repository: string;

    beforeEach(function() {
        folder = makeTemporaryFolder();
        repository = path.join(folder, 'repository');
    });

    afterEach(function() {
        removeTemporaryFolder(folder);
    });

    describe('reading HEAD from the .git files', function() {
        it('reads the commit of the branch checked out', function() {
            makeRepository(repository, { 'a.txt': 'a' });
            const second = commitFiles(repository, { 'a.txt': 'b' });

            expect(readHeadCommitFromFiles(repository)).toBe(second);
        });

        it('reads a branch whose ref git has packed', function() {
            const first = makeRepository(repository, { 'a.txt': 'a' });
            git(repository, 'pack-refs', '--all');

            expect(fs.existsSync(path.join(repository, '.git', 'refs', 'heads', 'main'))).toBeFalse();
            expect(readHeadCommitFromFiles(repository)).toBe(first);
        });

        it('reads a detached HEAD', function() {
            const first = makeRepository(repository, { 'a.txt': 'a' });
            commitFiles(repository, { 'a.txt': 'b' });
            git(repository, 'checkout', '--quiet', '--detach', first);

            expect(readHeadCommitFromFiles(repository)).toBe(first);
        });

        it('reads the HEAD of each worktree, from the worktree', function() {
            const first = makeRepository(repository, { 'a.txt': 'a' });
            const worktree = path.join(folder, 'worktree');
            git(repository, 'worktree', 'add', '--quiet', '-b', 'other', worktree);
            const other = commitFiles(worktree, { 'a.txt': 'other' });

            expect(readHeadCommitFromFiles(worktree)).toBe(other);
            expect(readHeadCommitFromFiles(repository)).toBe(first);
        });

        it('leaves to git what the files do not settle: ref storage other than files', function() {
            fs.mkdirSync(repository);
            try {
                git(repository, 'init', '--quiet', '--ref-format=reftable');
            } catch {
                pending('this git cannot make a repository with the reftable ref storage');
                return;
            }
            const first = commitFiles(repository, { 'a.txt': 'a' });

            expect(readHeadCommitFromFiles(repository)).toBeNull();
            expect(headCommit(repository)).toBe(first);
        });
    });

    describe('headCommit', function() {
        it('is the commit git gives for HEAD', function() {
            makeRepository(repository, { 'a.txt': 'a' });
            const second = commitFiles(repository, { 'a.txt': 'b' });

            expect(headCommit(repository)).toBe(second);
            expect(git(repository, 'rev-parse', 'HEAD')).toBe(second);
        });

        it('is null on a branch with no commit yet', function() {
            fs.mkdirSync(repository);
            git(repository, 'init', '--quiet');

            expect(headCommit(repository)).toBeNull();
        });

        it('is null in a folder that is not the top of a checkout, even inside one', function() {
            makeRepository(repository, { 'inside/a.txt': 'a' });
            const inside = path.join(repository, 'inside');

            expect(headCommit(inside)).toBeNull();
            expect(gitOutput(inside, ['rev-parse', 'HEAD'])).toBeNull();
        });
    });
});
