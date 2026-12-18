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

runCommand('tsc');
fs.writeFileSync('./build/server/card-data-hash.txt', computeCardDataHash());
