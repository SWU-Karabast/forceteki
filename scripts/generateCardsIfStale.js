/* eslint no-console:0 */
// Generates the card data in test/json (`npm run generate-cards`) unless it is already the card data of its inputs
// (cardDataHash.js) as they are: their hash is the one it was generated with. Every build script runs this first, so
// editing a mock, switching branches or pulling needs nothing more than a build, and writes the hash it returns to
// build/server/card-data-hash.txt, which the server checks the card data against at startup.
//
// The inputs rarely change, and hashing them takes 0.1 s or more on Windows, so git saves most builds from doing it.
// One `git status` tells whether they are exactly as the commit checked out has them, and their hash at that commit is
// recorded (test/json/card-data-commit.json) by the first build there. They are hashed while they have uncommitted
// changes, and where git cannot tell (the Docker build has no checkout). `git status` would not do by itself: it looks
// the same after another edit of a file not committed yet, and shows nothing once an edit is discarded, which
// test/json may still have. Line endings do not count in the hash, as git does not count them (cardDataHash.js).
// Should generation, which hashes the inputs again, get another hash than the build, the build takes that one and
// drops the record, so a record that is wrong for any reason lasts no longer than one rebuild.

const { execFileSync, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { HASH_INPUTS, computeCardDataHash, readCardDataHash } = require('./cardDataHash');

const projectRoot = path.join(__dirname, '..');
const recordFileName = 'card-data-commit.json';

const cardDataFolder = (root) => path.join(root, 'test', 'json');

/**
 * The commit checked out at `root`, when the inputs are exactly as it has them. Null when they are not (an edited, new
 * or deleted file, staged or not), or when git cannot tell.
 */
function findCommitOfInputs(root) {
    // Without a .git of its own, git would answer for a repository around the project, which may well ignore it.
    if (!fs.existsSync(path.join(root, '.git'))) {
        return null;
    }

    let status;
    try {
        status = execFileSync('git', [
            '--no-optional-locks', // leave the index alone: an editor may be using it
            'status', '--porcelain=v2', '--branch', '--no-ahead-behind', '--untracked-files=normal', '--', ...HASH_INPUTS
        ], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    } catch {
        return null;
    }

    // Header lines, `# branch.oid <commit>` among them, then a line for each file that is not as the commit has it.
    if (status.trimEnd().split('\n')
        .some((line) => !line.startsWith('# '))) {
        return null;
    }
    const match = (/^# branch\.oid ([0-9a-f]+)$/m).exec(status);
    return match ? match[1] : null;
}

/** The hash of the inputs at `commit`, when that is the commit recorded. */
function readRecordedHash(root, commit) {
    try {
        const record = JSON.parse(fs.readFileSync(path.join(cardDataFolder(root), recordFileName), 'utf8'));
        return record.commit === commit && typeof record.hash === 'string' ? record.hash : null;
    } catch {
        return null;
    }
}

function runGenerateCards(root) {
    console.log('----------------------');
    console.log('RUNNING: npm run generate-cards (test/json is out of date)');
    execSync('npm run generate-cards', { stdio: 'inherit', cwd: root });
}

/**
 * Generates the card data unless it is current, and returns the hash the card data in test/json was generated with. A
 * spec gives another project and a stand-in for `npm run generate-cards`.
 */
function generateCardsIfStale(root = projectRoot, generate = runGenerateCards) {
    const commit = findCommitOfInputs(root);
    const recordedHash = commit === null ? null : readRecordedHash(root, commit);
    const hash = recordedHash ?? computeCardDataHash(root);
    const recordPath = path.join(cardDataFolder(root), recordFileName);

    if (readCardDataHash(cardDataFolder(root)) === hash) {
        console.log('Card data in test/json is current.');
    } else {
        generate(root);

        // generation hashes the inputs again: another hash means the record was wrong, or the inputs changed meanwhile
        const generatedHash = readCardDataHash(cardDataFolder(root));
        if (generatedHash !== hash) {
            fs.rmSync(recordPath, { force: true });
            return generatedHash;
        }
    }

    if (commit !== null && recordedHash === null) {
        fs.writeFileSync(recordPath, `${JSON.stringify({ commit, hash }, null, 4)}\n`);
    }
    return hash;
}

module.exports = { generateCardsIfStale, recordFileName };

if (require.main === module) {
    generateCardsIfStale();
}
