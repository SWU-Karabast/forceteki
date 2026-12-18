const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const projectRoot = path.join(__dirname, '..');

// The inputs of `npm run generate-cards`. It writes their hash next to the card data (test/json/card-data-hash.txt),
// the builds copy it for the server's startup check, and `npm run check-card-data` says whether test/json is still the
// card data of the inputs as they are. The builds themselves ask git whether the inputs have changed
// (generateCardsIfStale.js). A directory stands for every file in it. What the scripts read from the server only to
// check the data (Constants.ts) is left out: a change there can only make generation fail.
const HASH_INPUTS = [
    'card-data', // the official records, the mocks and the patches
    'scripts/cardData', // the scripts that generate the card data from them
    'server/utils/deck/SwuSetData.ts', // the sets in release order, which decides each card's newest printing
];

function listFiles(root, relativePath) {
    const absolutePath = path.join(root, relativePath);
    if (!fs.statSync(absolutePath).isDirectory()) {
        return [relativePath];
    }

    return fs.readdirSync(absolutePath, { recursive: true })
        .map((entry) => path.join(relativePath, entry))
        .filter((entry) => fs.statSync(path.join(root, entry)).isFile())
        .sort();
}

/** The hash of the inputs under `root` (this project, unless a spec gives another). */
function computeCardDataHash(root = projectRoot) {
    const hash = crypto.createHash('sha256');
    for (const file of HASH_INPUTS.flatMap((input) => listFiles(root, input))) {
        // the path counts too, so moving or renaming a file changes the hash; posix separators keep it the same on every OS
        hash.update(file.split(path.sep).join('/'));
        hash.update(fs.readFileSync(path.join(root, file), 'utf8'));
    }
    return hash.digest('hex');
}

module.exports = { HASH_INPUTS, computeCardDataHash };
