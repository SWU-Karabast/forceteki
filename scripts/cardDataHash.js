const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const projectRoot = path.join(__dirname, '..');

// The inputs of `npm run get-cards`: the card data in test/json/ is stale when any of them changes. A directory
// stands for every file in it. Keep the CI cache keys (`hashFiles(...)` in .github/workflows/) in step with this.
const HASH_INPUTS = [
    'card-data-version.txt',
    'scripts/mockdata.js',
    'scripts/cardData', // the fetch script and its patches
];

function listFiles(relativePath) {
    const absolutePath = path.join(projectRoot, relativePath);
    if (!fs.statSync(absolutePath).isDirectory()) {
        return [relativePath];
    }

    return fs.readdirSync(absolutePath, { recursive: true })
        .map((entry) => path.join(relativePath, entry))
        .filter((entry) => fs.statSync(path.join(projectRoot, entry)).isFile())
        .sort();
}

function computeCardDataHash() {
    const hash = crypto.createHash('sha256');
    for (const file of HASH_INPUTS.flatMap(listFiles)) {
        // the path counts too, so moving or renaming a file changes the hash; posix separators keep it the same on every OS
        hash.update(file.split(path.sep).join('/'));
        hash.update(fs.readFileSync(path.join(projectRoot, file), 'utf8'));
    }
    return hash.digest('hex');
}

module.exports = { computeCardDataHash };
