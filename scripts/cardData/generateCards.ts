/* eslint no-console:0 */
// `npm run generate-cards`: generates the engine's card data in test/json from card-data/ (see generate.ts). Builds run
// it whenever test/json is not the card data of card-data/ and scripts/cardData/ as they are (generateCardsIfStale.js),
// so it is rarely run by hand. It needs no network.
//
// `npm run check-card-data` (`generate-cards --check`) checks card-data/ the same way without writing anything: no
// official file edited by hand, every file well formed, and card data that generates.

import fs from 'fs';
import path from 'path';
import { computeCardDataHash } from '../cardDataHash';
import { generateCardData, writeCardDataAsync } from './generate';
import { loadCardDataSources } from './sources';

const projectRoot = path.join(__dirname, '../..');
const outputFolder = path.join(projectRoot, 'test/json');

async function mainAsync() {
    const checkOnly = process.argv.includes('--check');

    // the hash of the inputs as they are before reading them, so a change made meanwhile is caught by the next build
    const hash = computeCardDataHash();
    const generated = generateCardData(loadCardDataSources());
    const summary = `${generated.cards.length} cards (${generated.officialCardCount} official cards, ${generated.mockCardNames.length} mocks, and tokens)`;

    if (checkOnly) {
        console.log(`The card data in card-data/ is valid: ${summary}.`);

        const hashPath = path.join(outputFolder, 'card-data-hash.txt');
        const installedHash = fs.existsSync(hashPath) ? fs.readFileSync(hashPath, 'utf8').trim() : null;
        if (installedHash !== hash) {
            console.log(`${path.relative(projectRoot, outputFolder)} is not its card data yet: the next build (npm test, test-fast, build, dev), or \`npm run generate-cards\`, writes it.`);
        }
    } else {
        await writeCardDataAsync(outputFolder, generated, hash);
        console.log(`Card data generated in ${path.relative(projectRoot, outputFolder)}: ${summary}.`);
    }

    for (const note of generated.report.notes) {
        console.log(`  Note: ${note}`);
    }
}

mainAsync().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
});
