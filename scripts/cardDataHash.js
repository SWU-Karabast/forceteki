const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const projectRoot = path.join(__dirname, '..');

// The inputs of `npm run generate-cards`: the card data in test/json/ is stale when their hash is no longer the one it
// was generated with, and the next build regenerates it (generateCardsIfStale.js). A directory stands for every file
// in it but hidden ones (isHiddenPath). What the scripts read from the server only to check the data (Constants.ts)
// is left out: a change there can only make generation fail.
const HASH_INPUTS = [
    'card-data', // the official records, the mocks and the patches
    'scripts/cardData', // the scripts that generate the card data from them
    'server/utils/deck/SwuSetData.ts', // the sets in release order, which decides each card's newest printing
];

/**
 * Whether a path in a folder of the inputs is hidden: its name, or a folder's on the way, starts with a dot. The OS
 * and editors put such files beside others (macOS's .DS_Store and ._ files, editor swap files), so generation does
 * not read them (scripts/cardData/files.ts) and the hash leaves them out.
 */
function isHiddenPath(relativePath) {
    return relativePath.split(/[\\/]/).some((name) => name.startsWith('.'));
}

/**
 * The text with CRLF line endings turned into LF. Git stores and compares text files that way (.gitattributes), and
 * line endings never change the card data, so neither the hash nor the official files' checksums count them.
 */
function normalizeLineEndings(text) {
    return text.replace(/\r\n/g, '\n');
}

function listFiles(root, relativePath) {
    const absolutePath = path.join(root, relativePath);
    if (!fs.statSync(absolutePath).isDirectory()) {
        return [relativePath];
    }

    return fs.readdirSync(absolutePath, { recursive: true })
        .filter((entry) => !isHiddenPath(entry))
        .map((entry) => path.join(relativePath, entry))
        .filter((entry) => fs.statSync(path.join(root, entry)).isFile())
        .sort();
}

/** The hash of the inputs under `root` (this project, unless a spec gives another). */
function computeCardDataHash(root = projectRoot) {
    const hash = crypto.createHash('sha256');
    for (const file of HASH_INPUTS.flatMap((input) => listFiles(root, input))) {
        // the path counts too, so moving or renaming a file changes the hash; posix separators keep it the same on every OS
        const posixPath = file.split(path.sep).join('/');

        // a null character ends each path and each file, so text that moves from one to the next changes the hash
        hash.update(`${posixPath}\0${normalizeLineEndings(fs.readFileSync(path.join(root, file), 'utf8'))}\0`);
    }
    return hash.digest('hex');
}

/** The hash the card data in `folder` was generated with (its card-data-hash.txt), or null when it has none. */
function readCardDataHash(folder) {
    const hashPath = path.join(folder, 'card-data-hash.txt');
    return fs.existsSync(hashPath) ? fs.readFileSync(hashPath, 'utf8').trim() : null;
}

module.exports = { HASH_INPUTS, computeCardDataHash, isHiddenPath, normalizeLineEndings, readCardDataHash };
