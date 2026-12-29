// From a response of FFG's API to the engine's card data, through the files of card-data/official, for a few cards
// that cover each card type and each kind of patch. The expected cards are what the old `get-cards` built from the
// same response (16 December 2026), with their lists in alphabetical order.

import path from 'path';
import { cardDataPatches, generateCardData, renderCardData } from '../../../../scripts/cardData/generate';
import type { ICardDataPatches, ICardDataSources } from '../../../../scripts/cardData/generate';
import { asSources, chooseRecords, emptyFetchReport, filterKnownSets, internalNamesOf, mapRecords } from '../../../../scripts/cardData/fetchRecords';
import type { IApiPrinting } from '../../../../scripts/cardData/officialApi';
import { applyOfficialFiles, planOfficialFiles } from '../../../../scripts/cardData/officialFolder';
import { loadCardDataSources } from '../../../../scripts/cardData/sources';
import { transpilingLoader, writeCardDataFolder } from './cardDataFolder';
import expectedCards from './fixtures/expectedCards.json';
import ffgResponse from './fixtures/ffgResponse.json';

/** The patches in card-data/patches for the cards named, so that every one of them finds its card. */
function patchesFor(names: Set<string>): ICardDataPatches {
    const forTheseCards = <T>(entries: Record<string, T>) => Object.fromEntries(Object.entries(entries).filter(([name]) => names.has(name)));
    return {
        fieldPatchSources: Object.fromEntries(Object.entries(cardDataPatches.fieldPatchSources).map(([source, patches]) => [source, forTheseCards(patches)])),
        nameCorrections: forTheseCards(cardDataPatches.nameCorrections),
        tokens: cardDataPatches.tokens,
        uniqueSymbol: forTheseCards(cardDataPatches.uniqueSymbol),
        upgradeStats: forTheseCards(cardDataPatches.upgradeStats),
        tokenTitleTranslations: cardDataPatches.tokenTitleTranslations,
        traitTranslationCorrections: cardDataPatches.traitTranslationCorrections,
    };
}

describe('Card data from FFG\'s response to the engine\'s card files', function() {
    it('gives the cards the old get-cards gave, byte for byte, with their lists in alphabetical order', function() {
        const report = emptyFetchReport();
        const printings = filterKnownSets(ffgResponse as IApiPrinting[], report);
        const noSources: ICardDataSources = { officialCards: [], sets: [], traitNames: {}, mocks: [], mockReprints: [] };
        const records = chooseRecords(mapRecords(printings, {}, report), noSources, report);

        const root = writeCardDataFolder({ sets: null });
        const officialFolder = path.join(root, 'official');
        applyOfficialFiles(officialFolder, planOfficialFiles(officialFolder, asSources(records, {}, noSources)));

        const names = new Set([...Object.keys(expectedCards), ...records.flatMap(internalNamesOf)]);
        const files = renderCardData(generateCardData(loadCardDataSources(root, transpilingLoader), patchesFor(names)));

        expect(report.notes).toEqual([]);
        for (const [name, card] of Object.entries(expectedCards)) {
            expect(files.get(`Card/${name}.json`))
                .withContext(name)
                .toBe(JSON.stringify(card, null, 2));
        }
    });
});
