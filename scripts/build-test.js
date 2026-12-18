const { execSync } = require('child_process');
const fs = require('fs');
const { generateCardsIfStale } = require('./generateCardsIfStale');

function runCommand(command) {
    console.log('----------------------');
    console.log('RUNNING: ' + command);
    execSync(command, { stdio: 'inherit' });
}

function readHash(hashPath) {
    return fs.existsSync(hashPath) ? fs.readFileSync(hashPath, 'utf8').trim() : null;
}

const cardDataHash = generateCardsIfStale();

const isFast = process.argv.length > 2 && process.argv[2] === '--fast-build';
let buildAll = !isFast;

if (!fs.existsSync('./build/server')) {
    fs.mkdirSync('./build/server', { recursive: true });
    buildAll = true;
}

// build/test/json is a copy of the card data, which the LKI audit (scripts/lki-audit) checks against test/json; the
// specs and the dev server read test/json itself. A full build always copies it afresh; a fast build only when it is
// not the card data in test/json (a branch switch or a pull changed it).
const copyCardData = buildAll || readHash('./build/test/json/card-data-hash.txt') !== readHash('./test/json/card-data-hash.txt');
if (copyCardData) {
    fs.rmSync('./build/test/json', { recursive: true, force: true });
}

if (!buildAll) {
    if (copyCardData) {
        runCommand('cpy ./test/json/ ./build/');
    }
    runCommand('tsc -p ./test/tsconfig.json');
} else {
    /*
    // Backup if concurrently breaks anything.
    runCommand('tsc -p tsconfig.testserver.json && tsc -p tsconfig.test.json && cpy ./test/json/ ./build/');
    */
    runCommand('concurrently "tsc" "tsc -p ./test/tsconfig.json" "cpy ./test/json/ ./build/"');
}

fs.writeFileSync('./build/server/card-data-hash.txt', cardDataHash);
