import fs from 'fs';
import path from 'path';
import { computeCardDataHash } from '../../../scripts/cardDataHash';
import { generateCardsIfStale, recordFileName } from '../../../scripts/generateCardsIfStale';
import { commitFiles, git, makeRepository, makeTemporaryFolder, removeTemporaryFolder, writeFile } from './gitRepository';

// A project with the inputs of the card data (cardDataHash.js), and a file that is not one of them.
const projectFiles = {
    '.gitignore': 'test/json/\n',
    'card-data/official/SOR/001-card.ts': 'card',
    'scripts/cardData/generate.ts': 'generate',
    'server/utils/deck/SwuSetData.ts': 'sets',
    'README.md': 'readme',
};

describe('generateCardsIfStale', function() {
    let project: string;
    let generatedCount: number;

    // stands in for `npm run generate-cards`: writes the card data's hash, as it does last
    const generate = (root: string) => {
        generatedCount++;
        writeFile(root, 'test/json/card-data-hash.txt', computeCardDataHash(root));
    };
    const build = () => generateCardsIfStale(project, generate);
    const recordedCommit = () => JSON.parse(fs.readFileSync(path.join(project, 'test', 'json', recordFileName), 'utf8')).commit;

    beforeEach(function() {
        spyOn(console, 'log');
        project = makeTemporaryFolder();
        generatedCount = 0;
    });

    afterEach(function() {
        removeTemporaryFolder(project);
    });

    describe('in a checkout', function() {
        beforeEach(function() {
            makeRepository(project, projectFiles);
        });

        it('generates the card data when there is none, and returns its hash', function() {
            const hash = build();

            expect(generatedCount).toBe(1);
            expect(hash).toBe(computeCardDataHash(project));
        });

        it('does not generate it again while HEAD stays at the commit it was found current at', function() {
            build();
            const hash = build();

            expect(generatedCount).toBe(1);
            expect(hash).toBe(computeCardDataHash(project));
        });

        it('only records the new commit when a commit leaves the inputs alone', function() {
            build();
            const commit = commitFiles(project, { 'README.md': 'changed' });
            build();

            expect(generatedCount).toBe(1);
            expect(recordedCommit()).toBe(commit);
        });

        for (const input of ['card-data/official/SOR/001-card.ts', 'scripts/cardData/generate.ts', 'server/utils/deck/SwuSetData.ts']) {
            it(`generates it again when a commit changes ${input}`, function() {
                build();
                commitFiles(project, { [input]: 'changed' });
                build();

                expect(generatedCount).toBe(2);
            });
        }

        it('generates it again after checking out a branch with other inputs, and not after one with the same', function() {
            git(project, 'checkout', '--quiet', '-b', 'other-cards');
            commitFiles(project, { 'card-data/official/SOR/001-card.ts': 'other' });
            git(project, 'checkout', '--quiet', '-b', 'other-readme', 'main');
            commitFiles(project, { 'README.md': 'other' });
            git(project, 'checkout', '--quiet', 'main');
            build();

            git(project, 'checkout', '--quiet', 'other-readme');
            build();
            expect(generatedCount).toBe(1);

            git(project, 'checkout', '--quiet', 'other-cards');
            build();
            expect(generatedCount).toBe(2);
        });

        it('generates it again when it has no record of a commit, as card data from before this check has none', function() {
            writeFile(project, 'test/json/card-data-hash.txt', computeCardDataHash(project));
            build();

            expect(generatedCount).toBe(1);
        });

        it('leaves uncommitted changes to the inputs to `npm run generate-cards`', function() {
            build();
            writeFile(project, 'card-data/official/SOR/001-card.ts', 'edited');
            build();

            expect(generatedCount).toBe(1);
        });
    });

    describe('where git cannot answer', function() {
        beforeEach(function() {
            for (const [file, content] of Object.entries(projectFiles)) {
                writeFile(project, file, content);
            }
        });

        it('compares the hash of the inputs, as builds used to', function() {
            build();
            build();
            expect(generatedCount).toBe(1);

            writeFile(project, 'card-data/official/SOR/001-card.ts', 'edited');
            build();
            expect(generatedCount).toBe(2);
        });
    });
});
