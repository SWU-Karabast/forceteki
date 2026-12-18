/* eslint no-console:0 */
// Generates the card data in test/json (`npm run generate-cards`) unless it is already the card data of card-data/ and
// scripts/cardData/ as they are: the hash it was written with (test/json/card-data-hash.txt) is theirs. Every build
// script runs this first, so switching branches or pulling needs nothing more than a build.

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { computeCardDataHash } = require('./cardDataHash');

const installedHashPath = path.join(__dirname, '..', 'test', 'json', 'card-data-hash.txt');

function isCardDataCurrent() {
    return fs.existsSync(installedHashPath) && fs.readFileSync(installedHashPath, 'utf8').trim() === computeCardDataHash();
}

function generateCardsIfStale() {
    if (isCardDataCurrent()) {
        console.log('Card data in test/json is current.');
        return;
    }

    console.log('----------------------');
    console.log('RUNNING: npm run generate-cards (test/json is not the card data of card-data/ as it is)');
    execSync('npm run generate-cards', { stdio: 'inherit', cwd: path.join(__dirname, '..') });
}

module.exports = { generateCardsIfStale };

if (require.main === module) {
    generateCardsIfStale();
}
