/* eslint no-console:0 */
// Generates the card data in test/json (`npm run generate-cards`) unless it is already the card data of the commit
// checked out. Every build script runs this first, and writes the hash it returns (test/json's card-data-hash.txt) to
// build/server/card-data-hash.txt, which the server checks the card data against at startup.
//
// The card data changes only with its inputs (cardDataHash.js), and those change in practice only when a commit,
// checkout, pull or rebase brings in other versions of them. So the check follows git rather than hashing the inputs,
// which takes about 0.1 s on Windows:
//   - test/json/card-data-commit.json records the commit test/json was last found current at, and git's ids of the
//     inputs there. When HEAD still points at that commit (read from the .git files: gitHead.js), test/json is current.
//   - When HEAD has moved, git gives the inputs' ids at the new commit (tens of milliseconds). The same ids, and only
//     the record moves on; other ids, and the card data is generated again.
// Uncommitted changes to the inputs are not seen: after editing them, run `npm run generate-cards`
// (`npm run check-card-data` says whether test/json is the card data of the inputs as they are). Where git cannot
// answer (no checkout, as in the Docker build, or no git), the inputs are hashed and compared, as builds used to.

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { HASH_INPUTS, computeCardDataHash } = require('./cardDataHash');
const { gitOutput, headCommit } = require('./gitHead');

const projectRoot = path.join(__dirname, '..');
const hashFileName = 'card-data-hash.txt';
const recordFileName = 'card-data-commit.json';

const cardDataFolder = (root) => path.join(root, 'test', 'json');

function readText(filePath) {
    return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8').trim() : null;
}

function readRecord(root) {
    try {
        const record = JSON.parse(fs.readFileSync(path.join(cardDataFolder(root), recordFileName), 'utf8'));
        return typeof record.commit === 'string' && typeof record.inputs === 'string' ? record : null;
    } catch {
        return null;
    }
}

/**
 * Whether test/json under `root` is the card data of the commit checked out, and the record to write once it is
 * (null when there is nothing new to record, or git cannot tell).
 * @returns {{ current: boolean, record: { commit: string, inputs: string } | null }}
 */
function checkCardData(root) {
    const installedHash = readText(path.join(cardDataFolder(root), hashFileName));
    const commit = headCommit(root);
    if (commit !== null) {
        const recorded = readRecord(root);
        if (installedHash !== null && recorded !== null && recorded.commit === commit) {
            return { current: true, record: null };
        }

        // one line per input: its mode, type, id and path (a missing input is left out)
        const inputs = gitOutput(root, ['ls-tree', commit, '--', ...HASH_INPUTS]);
        if (inputs !== null) {
            const current = installedHash !== null && recorded !== null && recorded.inputs === inputs;
            return { current, record: { commit, inputs } };
        }
    }

    return { current: installedHash !== null && installedHash === computeCardDataHash(root), record: null };
}

function writeRecord(root, record) {
    fs.writeFileSync(path.join(cardDataFolder(root), recordFileName), JSON.stringify(record, null, 4) + '\n');
}

function runGenerateCards(root) {
    console.log('----------------------');
    console.log('RUNNING: npm run generate-cards (test/json is not the card data of the commit checked out)');
    execSync('npm run generate-cards', { stdio: 'inherit', cwd: root });
}

/**
 * Generates the card data unless it is current, and returns its hash (test/json/card-data-hash.txt). A spec gives
 * another project and a stand-in for `npm run generate-cards`.
 */
function generateCardsIfStale(root = projectRoot, generate = runGenerateCards) {
    const { current, record } = checkCardData(root);
    if (current) {
        console.log('Card data in test/json is current.');
    } else {
        generate(root);
    }

    if (record !== null) {
        writeRecord(root, record);
    }
    return readText(path.join(cardDataFolder(root), hashFileName));
}

module.exports = { generateCardsIfStale, recordFileName };

if (require.main === module) {
    generateCardsIfStale();
}
