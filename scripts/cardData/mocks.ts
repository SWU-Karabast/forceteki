// Mock cards (card-data/mocks): cards FFG has not published yet, defined by hand, one file per card at
// mocks/<SET>/<NNN>-<internal name>.ts, and mocks/reprints.ts, upcoming printings of published cards.

import type { IMockCard, IMockReprint } from '../../card-data/defineCard';
import { mockTypeFields } from '../../card-data/defineCard';
import type { CardDataFile } from './cardDataFile';
import { buildInternalName, cardFilePath, formatSetCode } from './cardRecord';
import type { FieldRules } from './fieldRules';
import { basicRules, checkFields, checkTypeFields } from './fieldRules';

/** The path of the reprints file, relative to card-data/mocks. */
export const mockReprintsFileName = 'reprints.ts';

const mockRules: Record<keyof IMockCard, FieldRules[string]> = {
    title: { ...basicRules.text, required: true },
    subtitle: basicRules.text,
    type: { ...basicRules.type, required: true },
    unique: { required: true, check: (value) => typeof value === 'boolean', expected: 'true or false' },
    cost: basicRules.count,
    power: basicRules.stat,
    hp: basicRules.stat,
    arena: basicRules.arena,
    aspects: basicRules.aspects,
    traits: basicRules.traits,
    keywords: basicRules.mockKeywords,
    text: basicRules.text,
    deployBox: basicRules.text,
    epicAction: basicRules.text,
    hasNonKeywordAbility: { check: (value) => typeof value === 'boolean', expected: 'true or false' },
    upgradePower: basicRules.stat,
    upgradeHp: basicRules.stat,
    pilotText: basicRules.text,
    backSideTitle: basicRules.text,
    backSideSubtitle: basicRules.text,
    backSideAspects: basicRules.aspects,
    backSideTraits: basicRules.traits,
    printing: { ...basicRules.printing, required: true },
};

/** The fields only some types of mock have, and which each type must have and may have. */
const typeSpecificFields = [...new Set(Object.values(mockTypeFields).flatMap(({ required, optional }) => [...required, ...optional]))];
const allowedByType = Object.fromEntries(Object.entries(mockTypeFields).map(([type, { required, optional }]) => [type, [...required, ...optional]]));
const requiredByType = Object.fromEntries(Object.entries(mockTypeFields).map(([type, { required }]) => [type, required]));

const reprintRules: FieldRules = {
    internalName: { ...basicRules.text, required: true },
    printing: { ...basicRules.printing, required: true },
};

export function mockInternalName(mock: IMockCard) {
    return buildInternalName(mock.title, mock.subtitle);
}

/** Where a mock's file goes, relative to card-data/mocks. */
export function mockCardPath(mock: IMockCard): string {
    return cardFilePath(mock.printing, mockInternalName(mock));
}

/** The problems with a mock read from `filePath` (relative to card-data/mocks). */
export function checkMock(mock: unknown, filePath: string): string[] {
    const problems = checkFields(mock, mockRules);
    if (problems.length > 0) {
        return problems;
    }

    problems.push(...checkTypeFields(mock as IMockCard, typeSpecificFields, allowedByType, requiredByType));

    // the engine reads Piloting's cost from the Piloting text, and only reads that text for a card with Piloting
    const { keywords = [], pilotText } = mock as IMockCard;
    const hasPiloting = keywords.some((keyword) => keyword.split(' ')[0] === 'piloting');
    if (hasPiloting && pilotText == null) {
        problems.push('has Piloting but no pilotText, which gives its cost (\'Piloting [2 resources]\', then its ability)');
    } else if (!hasPiloting && pilotText != null) {
        problems.push('has a pilotText but not the keyword piloting');
    }
    if (problems.length > 0) {
        return problems;
    }

    const expectedPath = mockCardPath(mock as IMockCard);
    return expectedPath === filePath ? [] : [`should be named ${expectedPath}, after its printing and title`];
}

/** The problems with the reprints read from mocks/reprints.ts. */
export function checkMockReprints(reprints: unknown): string[] {
    if (!Array.isArray(reprints)) {
        return ['is not a list'];
    }
    return reprints.flatMap((reprint, index) => checkFields(reprint, reprintRules).map((problem) => `reprint ${index + 1} ${problem}`));
}

/** A mock's card data. Its id is its internal name followed by `-id`. */
export function buildMockCard(mock: IMockCard): CardDataFile {
    const textElements: string[] = [];
    const keywords: string[] = [];
    if (mock.keywords) {
        textElements.push(...mock.keywords.map((keyword) => keyword.charAt(0).toUpperCase() + keyword.slice(1)));

        // the keyword without its value ('restore 1' is 'restore')
        keywords.push(...mock.keywords.map((keyword) => keyword.split(' ')[0]));
    }
    if (mock.hasNonKeywordAbility) {
        textElements.push('mock ability text');
    }

    const abilityText = textElements.join('\n');
    let deployBox: string | null = null;
    let text = '';
    if (mock.type === 'leader') {
        deployBox = abilityText;
    } else {
        text = abilityText;
    }

    if (mock.text != null) {
        text = mock.text;
    }

    if (mock.deployBox != null) {
        deployBox = mock.deployBox;
    }

    const internalName = mockInternalName(mock);
    const setId = { ...mock.printing };
    const data: CardDataFile = {
        title: mock.title,
        subtitle: mock.subtitle ?? '',
        cost: mock.cost ?? null,
        hp: mock.hp ?? null,
        power: mock.power ?? null,
        text,
        deployBox,
        epicAction: mock.epicAction ?? '',
        unique: mock.unique,
        rules: null,
        upgradePower: mock.upgradePower ?? null,
        upgradeHp: mock.upgradeHp ?? null,
        id: internalName + '-id',
        aspects: mock.aspects ?? [],
        traits: mock.traits ?? [],
        keywords,
        types: [mock.type],
        setId,
        internalName,
        arena: mock.arena ?? null,
    };

    if (mock.pilotText != null) {
        data.pilotText = mock.pilotText;
    }

    // a double-sided leader whose back is a different character
    if (mock.backSideTitle != null) {
        data.backSideTitle = mock.backSideTitle;
    }
    if (mock.backSideSubtitle != null) {
        data.backSideSubtitle = mock.backSideSubtitle;
    }
    if (mock.backSideTraits != null) {
        data.backSideTraits = mock.backSideTraits;
    }
    if (mock.backSideAspects != null) {
        data.backSideAspects = mock.backSideAspects;
    }

    data.setCodes = [setId];

    return data;
}

/**
 * Puts the mocks first, then the other cards, and adds the mock reprints to the cards they reprint. A mock must not
 * have the name or a printing of another card: generate.ts checks that first.
 */
export function addMockCards(cards: CardDataFile[], mocks: IMockCard[], mockReprints: IMockReprint[], notes: string[]) {
    const mockCards = mocks.map(buildMockCard);
    const allCards = [...mockCards, ...cards];

    for (const reprint of mockReprints) {
        const matches = allCards.filter((card) => card.internalName === reprint.internalName);
        if (matches.length === 0) {
            throw new Error(`mocks/${mockReprintsFileName}: no card is named ${reprint.internalName}: check the internal name`);
        }

        let addedCount = 0;
        for (const card of matches) {
            card.setCodes ??= [card.setId as Required<CardDataFile['setId']>];
            if (card.setCodes.some((setCode) => setCode.set === reprint.printing.set && setCode.number === reprint.printing.number)) {
                continue;
            }

            card.setCodes.push({ ...reprint.printing });
            addedCount++;
        }

        if (addedCount === 0) {
            notes.push(`mocks/${mockReprintsFileName}: ${reprint.internalName} already has the printing ${formatSetCode(reprint.printing)} in the official data: remove the mock reprint`);
        }
    }

    return { mockCardNames: mockCards.map((card) => card.internalName), cards: allCards };
}
