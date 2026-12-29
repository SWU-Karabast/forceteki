import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { computeCardDataHash, readCardDataHash } from '../../../scripts/cardDataHash';
import { generateCardsIfStale, recordFileName } from '../../../scripts/generateCardsIfStale';
import { overrideEnv } from '../../helpers/server/ServerTestEnv';

const mock = 'card-data/mocks/HMW/001-old-mock.ts';
const newMock = 'card-data/mocks/HMW/002-new-mock.ts';

// A project with the inputs of the card data (cardDataHash.js), and a file that is not one of them.
const projectFiles = {
    '.gitignore': 'test/json/\n',
    [mock]: 'old',
    'scripts/cardData/generate.ts': 'script',
    'server/utils/deck/SwuSetData.ts': 'sets',
    'README.md': 'readme',
};

describe('generateCardsIfStale', function() {
    let folder: string;
    let project: string;
    let generatedCount: number;
    let restoreEnv: () => void;

    /** Runs git itself in `root`, as someone whose own settings play no part, and returns what it prints. */
    function git(root: string, ...args: string[]): string {
        const settings = [
            'user.name=Spec',
            'user.email=spec@example.com',
            'commit.gpgsign=false',
            'init.defaultBranch=main',
            'core.autocrlf=false',
            'core.hooksPath=no-hooks',
        ].flatMap((setting) => ['-c', setting]);
        return execFileSync('git', [...settings, ...args], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trimEnd();
    }

    /** Writes a file of the project, creating its folder. */
    function write(file: string, content: string) {
        fs.mkdirSync(path.dirname(path.join(project, file)), { recursive: true });
        fs.writeFileSync(path.join(project, file), content);
    }

    /** Commits everything in the project, and returns the new commit. */
    function commitAll(): string {
        git(project, 'add', '--all');
        git(project, 'commit', '--quiet', '--message', 'change');
        return git(project, 'rev-parse', 'HEAD');
    }

    /** Stands in for `npm run generate-cards`, which writes the hash of the inputs beside the card data. */
    function generate() {
        generatedCount++;
        write('test/json/card-data-hash.txt', computeCardDataHash(project));
    }

    /** Builds, checks that test/json then has the card data of the inputs as they are, and returns whether it was generated. */
    function build(): boolean {
        const generatedBefore = generatedCount;
        const hash = generateCardsIfStale(project, generate);

        expect(hash).toBe(computeCardDataHash(project));
        expect(readCardDataHash(path.join(project, 'test', 'json'))).toBe(hash);
        return generatedCount > generatedBefore;
    }

    beforeEach(function() {
        // When a git hook runs the specs, its variables would point git at the repository of the hook.
        const gitVariables = Object.keys(process.env).filter((name) => name.startsWith('GIT_'));
        restoreEnv = overrideEnv(Object.fromEntries(gitVariables.map((name) => [name, undefined])));

        spyOn(console, 'log');
        generatedCount = 0;
        folder = fs.mkdtempSync(path.join(os.tmpdir(), 'generate-cards-spec-'));
        project = path.join(folder, 'project');
        for (const [file, content] of Object.entries(projectFiles)) {
            write(file, content);
        }
    });

    afterEach(function() {
        fs.rmSync(folder, { recursive: true, force: true, maxRetries: 3 });
        restoreEnv();
    });

    describe('in a checkout', function() {
        beforeEach(function() {
            git(project, 'init', '--quiet');
            commitAll();
        });

        it('generates the card data when there is none, and not again while nothing changes', function() {
            expect(build()).toBeTrue();
            expect(build()).toBeFalse();
        });

        const uncommittedChanges: [string, () => void][] = [
            ['a new mock', () => write(newMock, 'new')],
            ['an edited mock', () => write(mock, 'edited')],
            ['a deleted mock', () => fs.rmSync(path.join(project, mock))],
            ['a staged edit', () => {
                write(mock, 'edited');
                git(project, 'add', mock);
            }],
            ['an edited script', () => write('scripts/cardData/generate.ts', 'edited')],
            ['an edited set list', () => write('server/utils/deck/SwuSetData.ts', 'edited')],
        ];
        for (const [name, change] of uncommittedChanges) {
            it(`generates it again for ${name} that is not committed, and once more when that is discarded`, function() {
                build();

                change();
                expect(build()).toBeTrue();
                expect(build()).toBeFalse();

                git(project, 'stash', 'push', '--include-untracked', '--quiet');
                expect(build()).toBeTrue();
            });
        }

        it('generates it again for each edit of a mock that is not committed yet', function() {
            build();

            write(newMock, 'one');
            expect(build()).toBeTrue();
            write(newMock, 'two');
            expect(build()).toBeTrue();
        });

        it('generates it again when it was generated by hand from an edit that is then discarded', function() {
            build();
            write(mock, 'edited');
            generate();
            git(project, 'checkout', '--', mock);

            expect(build()).toBeTrue();
        });

        it('does not generate it again when the change it was generated from is committed', function() {
            build();
            write(newMock, 'new');
            build();
            commitAll();

            expect(build()).toBeFalse();
        });

        it('generates it again at a commit with other inputs, and not at one with the same', function() {
            git(project, 'checkout', '--quiet', '-b', 'other-cards');
            write(mock, 'other');
            commitAll();
            git(project, 'checkout', '--quiet', '-b', 'other-readme', 'main');
            write('README.md', 'other');
            commitAll();
            build();

            git(project, 'checkout', '--quiet', 'main');
            expect(build()).toBeFalse();
            git(project, 'checkout', '--quiet', 'other-cards');
            expect(build()).toBeTrue();
        });

        it('sees a new mock when the git settings hide untracked files', function() {
            git(project, 'config', 'status.showUntrackedFiles', 'no');
            build();
            write(newMock, 'new');

            expect(build()).toBeTrue();
        });

        it('generates it again when it is of other inputs and has no record, as `get-cards` left it', function() {
            write('test/json/card-data-hash.txt', 'the hash of the inputs of get-cards');

            expect(build()).toBeTrue();
        });

        it('keeps the hash right when git rewrites a file saved with other line endings', function() {
            write('.gitattributes', '* text=auto eol=lf\n');
            write(newMock, 'line one\r\nline two\r\n');
            commitAll();
            build();

            // checking out another commit and back writes the file again, with LF line endings
            git(project, 'checkout', '--quiet', 'HEAD~1');
            git(project, 'checkout', '--quiet', 'main');
            expect(fs.readFileSync(path.join(project, newMock), 'utf8')).toBe('line one\nline two\n');
            write(mock, 'edited');
            build();
            git(project, 'checkout', '--', mock);

            expect(build()).toBeTrue();
            expect(build()).toBeFalse();
        });

        describe('the record of the inputs\' hash at a commit', function() {
            it('saves hashing them while they have no uncommitted changes', function() {
                // a hash they cannot have, so it can only come from the record
                write('test/json/card-data-hash.txt', 'recorded');
                write(`test/json/${recordFileName}`, JSON.stringify({ commit: git(project, 'rev-parse', 'HEAD'), hash: 'recorded' }));
                write('README.md', 'an edit that is not of an input');

                expect(generateCardsIfStale(project, generate)).toBe('recorded');
                expect(generatedCount).toBe(0);
            });

            it('moves to the next commit built', function() {
                build();
                write('README.md', 'edited');
                const commit = commitAll();
                build();

                expect(JSON.parse(fs.readFileSync(path.join(project, 'test', 'json', recordFileName), 'utf8')))
                    .toEqual({ commit, hash: computeCardDataHash(project) });
            });

            it('is made again when it cannot be used', function() {
                build();
                for (const unusable of ['{ "commit":', JSON.stringify({ commit: git(project, 'rev-parse', 'HEAD') })]) {
                    write(`test/json/${recordFileName}`, unusable);

                    expect(build()).toBeFalse();
                }
            });

            it('is dropped when generation gets another hash, so the next build puts it right', function() {
                build();
                const commit = git(project, 'rev-parse', 'HEAD');
                write(`test/json/${recordFileName}`, JSON.stringify({ commit, hash: 'wrong' }));

                expect(build()).toBeTrue();
                expect(fs.existsSync(path.join(project, 'test', 'json', recordFileName))).toBeFalse();

                expect(build()).toBeFalse();
                expect(JSON.parse(fs.readFileSync(path.join(project, 'test', 'json', recordFileName), 'utf8')))
                    .toEqual({ commit, hash: computeCardDataHash(project) });
            });
        });
    });

    describe('where git cannot tell', function() {
        it('hashes the inputs on every build', function() {
            expect(build()).toBeTrue();
            expect(build()).toBeFalse();

            write(mock, 'edited');
            expect(build()).toBeTrue();
        });

        it('does not generate it again for a hidden file, such as the .DS_Store macOS adds', function() {
            build();

            write('card-data/mocks/.DS_Store', 'Finder');
            write('scripts/cardData/.generate.ts.swp', 'an editor');
            expect(build()).toBeFalse();
        });

        it('does not generate it again when only a file\'s line endings change', function() {
            write(mock, 'line one\r\nline two\r\n');
            build();

            write(mock, 'line one\nline two\n');
            expect(build()).toBeFalse();
        });

        it('generates it again when a file is merged into the one before it, name and all', function() {
            write(mock, 'one');
            write(newMock, 'two');
            build();

            // the names and contents, one after another, are the same text as before
            fs.rmSync(path.join(project, newMock));
            write(mock, `one${newMock}two`);
            expect(build()).toBeTrue();
        });

        it('does not ask a repository around the project, which may ignore it', function() {
            git(folder, 'init', '--quiet');
            fs.writeFileSync(path.join(folder, '.gitignore'), 'project/\n');
            git(folder, 'add', '--all');
            git(folder, 'commit', '--quiet', '--message', 'around');
            build();
            write(mock, 'edited');

            expect(build()).toBeTrue();
        });
    });
});
