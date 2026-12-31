const { execSync } = require('child_process');
const fs = require('fs');
const { generateCardsIfStale } = require('./generateCardsIfStale');

function runCommand(command) {
    console.log('----------------------');
    console.log('RUNNING: ' + command);
    execSync(command, { stdio: 'inherit' });
}

const cardDataHash = generateCardsIfStale();

fs.mkdirSync('./build/server', { recursive: true });

runCommand('tsc');
fs.writeFileSync('./build/server/card-data-hash.txt', cardDataHash);
