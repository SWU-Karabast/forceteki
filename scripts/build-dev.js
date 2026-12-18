const { execSync } = require('child_process');
const fs = require('fs');
const { computeCardDataHash } = require('./cardDataHash');
const { generateCardsIfStale } = require('./generateCardsIfStale');

function runCommand(command) {
    console.log('----------------------');
    console.log('RUNNING: ' + command);
    execSync(command, { stdio: 'inherit' });
}

generateCardsIfStale();

fs.mkdirSync('./build/server', { recursive: true });

// a fresh copy of the card data, so none of a previous one is left behind
fs.rmSync('./build/test/json', { recursive: true, force: true });

// Run TypeScript compilation
runCommand('concurrently "tsc" "tsc -p ./test/tsconfig.json" "cpy ./test/json/ ./build/"');

fs.writeFileSync('./build/server/card-data-hash.txt', computeCardDataHash());

console.log('Build-dev process completed.');