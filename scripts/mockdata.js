const mockCards = [
    // -------- Begin Mock Cards --------
    buildMockCard({
        title: 'Kylo Ren',
        subtitle: 'Force Majeure',
        cost: 6,
        power: 3,
        hp: 7,
        hasNonKeywordAbility: true,
        text: 'Action [1 resource, Exhaust]: Attack with a unit. For this attack, it deals combat damage equal to its remaining HP instead of its power.',
        deployBox: 'While a friendly unit is attacking, you may have it deal combat damage equal to its remaining HP instead of its power.',
        epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
        aspects: ['vigilance', 'villainy'],
        traits: ['force', 'first order', 'official'],
        types: ['leader'],
        setId: {
            set: 'SKY',
            number: 3
        },
        unique: true,
        arena: 'ground',
        internalName: 'kylo-ren#force-majeure'
    }),
    buildMockCard({
        title: 'Rey',
        subtitle: 'All the Jedi',
        cost: 7,
        power: 5,
        hp: 8,
        hasNonKeywordAbility: true,
        text: 'Action [Exhaust]: Play a unit (paying its cost). If you do, search the top 3 cards of your deck for a Jedi card and discard it. (Put the other cards on the bottom of your deck in a random order.)',
        deployBox: 'When Deployed: You may inherit Jedi. This unit uses the "When Played" abilities of the inherited card as if she were just played.\nOn Attack: You may inherit Jedi. This unit uses the "On Attack" abilities of the inherited card.',
        epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
        aspects: ['aggression', 'heroism'],
        traits: ['force', 'jedi', 'resistance'],
        types: ['leader'],
        setId: {
            set: 'SKY',
            number: 14
        },
        unique: true,
        arena: 'ground',
        internalName: 'rey#all-the-jedi'
    }),
    buildMockCard({
        title: 'Thrawn\'s Legionnaire',
        cost: 2,
        power: 3,
        hp: 2,
        hasNonKeywordAbility: true,
        text: 'When Defeated: You may inherit Trooper (purge another Trooper card from your discard pile). If you do, return this unit from your discard pile to your hand.',
        aspects: ['vigilance', 'villainy'],
        traits: ['imperial', 'night', 'undead', 'trooper'],
        types: ['unit'],
        setId: {
            set: 'SKY',
            number: 44
        },
        unique: false,
        arena: 'ground',
        internalName: 'thrawns-legionnaire'
    }),
    buildMockCard({
        title: 'Albrekh',
        subtitle: 'Sith Alchemist',
        cost: 4,
        power: 3,
        hp: 5,
        hasNonKeywordAbility: true,
        text: 'When Played: Search the top 8 cards of your deck for an upgrade, reveal it, and draw it. The next copy of that card you play this phase costs 2 resources less.',
        aspects: ['vigilance', 'villainy'],
        traits: ['first order', 'sith'],
        types: ['unit'],
        setId: {
            set: 'SKY',
            number: 46
        },
        unique: true,
        arena: 'ground',
        internalName: 'albrekh#sith-alchemist'
    }),
    buildMockCard({
        title: 'Supporting UA-TT',
        cost: 5,
        power: 4,
        hp: 7,
        hasNonKeywordAbility: true,
        text: 'When Played: Heal up to 5 damage from among friendly units.',
        aspects: ['vigilance', 'villainy'],
        traits: ['first order', 'vehicle', 'walker'],
        types: ['unit'],
        setId: {
            set: 'SKY',
            number: 49
        },
        unique: false,
        arena: 'ground',
        internalName: 'supporting-uatt'
    }),
    buildMockCard({
        title: 'Kylo Ren\'s Lightsaber',
        subtitle: 'Watch Your Fingers',
        cost: 2,
        power: 0,
        upgradePower: 0,
        hp: 3,
        upgradeHp: 3,
        hasNonKeywordAbility: true,
        text: 'Attach to a non-Vehicle unit.\nAttached unit gains: "While defending, you may have this unit deal combat damage equal to its remaining HP instead of its power."',
        aspects: ['vigilance', 'villainy'],
        traits: ['item', 'weapon', 'lightsaber'],
        types: ['upgrade'],
        setId: {
            set: 'SKY',
            number: 53
        },
        unique: true,
        internalName: 'kylo-rens-lightsaber#watch-your-fingers'
    }),
    buildMockCard({
        title: 'Anakin Skywalker',
        subtitle: 'Small Fry',
        cost: 2,
        power: 2,
        hp: 3,
        hasNonKeywordAbility: true,
        text: 'When Played: If you control another unique unit, give an Experience token to this unit.',
        aspects: ['vigilance', 'heroism'],
        traits: ['force'],
        types: ['unit'],
        setId: {
            set: 'SKY',
            number: 58
        },
        unique: true,
        arena: 'ground',
        internalName: 'anakin-skywalker#small-fry'
    }),
    buildMockCard({
        title: 'Luke Skywalker',
        subtitle: 'Like My Father Before Me',
        cost: 8,
        power: 6,
        hp: 7,
        hasNonKeywordAbility: true,
        text: 'Restore 5\nWhen Played: You may inherit Jedi. If you do, defeat a non-leader unit.',
        aspects: ['vigilance', 'heroism'],
        keywords: ['restore 5'],
        traits: ['force', 'jedi', 'rebel'],
        types: ['unit'],
        setId: {
            set: 'SKY',
            number: 67
        },
        unique: true,
        arena: 'ground',
        internalName: 'luke-skywalker#like-my-father-before-me'
    }),
    buildMockCard({
        title: 'Trudgen',
        subtitle: 'Trophy Collector',
        cost: 3,
        power: 3,
        hp: 4,
        hasNonKeywordAbility: true,
        text: 'When an enemy unit is defeated: Give an Experience token to a friendly unit.',
        aspects: ['command', 'villainy'],
        traits: ['first order'],
        types: ['unit'],
        setId: {
            set: 'SKY',
            number: 97
        },
        unique: true,
        arena: 'ground',
        internalName: 'trudgen#trophy-collector'
    }),
    buildMockCard({
        title: 'General Hux',
        subtitle: 'Malicious Compliance',
        cost: 4,
        power: 4,
        hp: 5,
        hasNonKeywordAbility: true,
        text: 'While you control a First Order leader, this unit gets +0/+2 and gains Overwhelm.\nWhile an opponent controls a ground unit, this unit can\'t attack bases.',
        aspects: ['command', 'villainy'],
        traits: ['first order', 'official'],
        types: ['unit'],
        setId: {
            set: 'SKY',
            number: 98
        },
        unique: true,
        arena: 'ground',
        internalName: 'general-hux#malicious-compliance'
    }),
    buildMockCard({
        title: 'Night Buzzard',
        subtitle: 'Floating Dungeon',
        cost: 6,
        power: 4,
        hp: 8,
        hasNonKeywordAbility: false,
        text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nOverwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
        aspects: ['command', 'villainy'],
        keywords: ['sentinel', 'overwhelm'],
        traits: ['first order', 'vehicle', 'transport'],
        types: ['unit'],
        setId: {
            set: 'SKY',
            number: 103
        },
        unique: true,
        arena: 'space',
        internalName: 'night-buzzard#floating-dungeon'
    }),
    buildMockCard({
        title: 'Rose Tico',
        subtitle: 'I Saved You, Dummy',
        cost: 5,
        power: 4,
        hp: 6,
        hasNonKeywordAbility: true,
        text: 'Bolster 2\nWhen Played/When Defeated: The next event played by each opponent this round loses all abilities.',
        aspects: ['command', 'heroism'],
        keywords: ['bolster 2'],
        traits: ['resistance'],
        types: ['unit'],
        setId: {
            set: 'SKY',
            number: 115
        },
        unique: true,
        arena: 'ground',
        internalName: 'rose-tico#i-saved-you-dummy'
    }),
    buildMockCard({
        title: 'Bash',
        cost: 3,
        hasNonKeywordAbility: true,
        text: 'A friendly unit deals damage equal to its remaining HP to another unit in its arena.',
        aspects: ['command'],
        traits: ['tactic'],
        types: ['event'],
        setId: {
            set: 'SKY',
            number: 139
        },
        unique: false,
        internalName: 'bash'
    }),
    buildMockCard({
        title: 'Darth Vader',
        subtitle: 'Fueled by Hate',
        cost: 6,
        power: 4,
        hp: 8,
        hasNonKeywordAbility: true,
        text: 'This unit gets +2/+0 for each card named Anakin Skywalker in your discard pile.\nWhile this unit has 10 or more power, he gains Saboteur.',
        aspects: ['aggression', 'villainy'],
        traits: ['force', 'sith'],
        types: ['unit'],
        setId: {
            set: 'SKY',
            number: 149
        },
        unique: true,
        arena: 'ground',
        internalName: 'darth-vader#fueled-by-hate'
    }),
    buildMockCard({
        title: 'Anakin Skywalker',
        subtitle: 'I\'m Taking Him Now!',
        cost: 6,
        power: 7,
        hp: 5,
        hasNonKeywordAbility: true,
        text: 'Overwhelm\nWhen Played: Choose one: Either deal 5 damage to an enemy unit or deal 2 damage to each enemy unit.',
        aspects: ['aggression', 'aggression', 'heroism'],
        keywords: ['overwhelm'],
        traits: ['force', 'jedi', 'republic'],
        types: ['unit'],
        setId: {
            set: 'SKY',
            number: 154
        },
        unique: true,
        arena: 'ground',
        internalName: 'anakin-skywalker#im-taking-him-now'
    }),
    buildMockCard({
        title: 'Adi Gallia',
        subtitle: 'Rise',
        cost: 5,
        power: 3,
        hp: 6,
        hasNonKeywordAbility: true,
        text: 'Raid 3\nOverwhelm\nWhen Played: Give a friendly unit Raid 3 or Overwhelm for this phase.',
        aspects: ['aggression', 'heroism'],
        keywords: ['raid 3', 'overwhelm'],
        traits: ['force', 'jedi', 'republic'],
        types: ['unit'],
        setId: {
            set: 'SKY',
            number: 162
        },
        unique: true,
        arena: 'ground',
        internalName: 'adi-gallia#rise'
    }),
    buildMockCard({
        title: 'Mace Windu',
        subtitle: 'Double Whammy',
        cost: 7,
        power: 4,
        hp: 8,
        hasNonKeywordAbility: true,
        text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nOn Attack: If this unit is attacking a unit, double his power for this attack.',
        aspects: ['aggression', 'heroism'],
        keywords: ['overwhelm'],
        traits: ['force', 'jedi', 'republic'],
        types: ['unit'],
        setId: {
            set: 'SKY',
            number: 165
        },
        unique: true,
        arena: 'ground',
        internalName: 'mace-windu#double-whammy'
    }),
    buildMockCard({
        title: 'The Skywalker Lightsaber',
        subtitle: 'Legacy Ignited',
        cost: 4,
        power: 2,
        upgradePower: 2,
        hp: 2,
        upgradeHp: 2,
        hasNonKeywordAbility: true,
        text: 'Attach to a non-Vehicle unit.\nWhen Played: You may inherit Jedi (purge a Jedi card from your discard pile). If you do, deal 4 damage to a unit.',
        aspects: ['aggression', 'heroism'],
        traits: ['item', 'weapon', 'lightsaber'],
        types: ['upgrade'],
        setId: {
            set: 'SKY',
            number: 167
        },
        unique: true,
        internalName: 'the-skywalker-lightsaber#legacy-ignited'
    }),
    buildMockCard({
        title: 'Shu Mai',
        subtitle: 'Commerce Guild Presidente',
        cost: 2,
        power: 2,
        hp: 4,
        hasNonKeywordAbility: true,
        text: 'On Attack: You may inherit Separatist any number of times. For each card inherited this way, ready a resource.',
        aspects: ['cunning', 'villainy'],
        traits: ['separatist', 'official'],
        types: ['unit'],
        setId: {
            set: 'SKY',
            number: 194
        },
        unique: true,
        arena: 'ground',
        internalName: 'shu-mai#commerce-guild-presidente'
    }),
    buildMockCard({
        title: 'Admiral Ozzel',
        subtitle: 'In the Hot Seat',
        cost: 3,
        power: 4,
        hp: 3,
        hasNonKeywordAbility: true,
        text: 'Bolster 1 (When a friendly unit enters play, you may defeat this unit to give 1 Experience token to that unit.)\nWhen Defeated: Exhaust an enemy unit.',
        aspects: ['cunning', 'villainy'],
        keywords: ['bolster 1'],
        traits: ['imperial', 'official'],
        types: ['unit'],
        setId: {
            set: 'SKY',
            number: 195
        },
        unique: true,
        arena: 'ground',
        internalName: 'admiral-ozzel#in-the-hot-seat'
    }),
    buildMockCard({
        title: 'Aayla Secura',
        subtitle: 'Let It Guide You',
        cost: 2,
        power: 3,
        hp: 3,
        hasNonKeywordAbility: true,
        text: 'On Attack: The next Jedi unit you play this phase enters play ready.',
        aspects: ['cunning', 'heroism'],
        traits: ['force', 'jedi', 'republic', 'twi\'lek'],
        types: ['unit'],
        setId: {
            set: 'SKY',
            number: 206
        },
        unique: true,
        arena: 'ground',
        internalName: 'aayla-secura#let-it-guide-you'
    }),
    buildMockCard({
        title: 'Ezra Bridger',
        subtitle: 'Follow the Light',
        cost: 3,
        power: 3,
        hp: 4,
        hasNonKeywordAbility: true,
        text: 'When Played: You may discard a card from your hand. If you do, return a non-leader unit that costs the same as the discarded card to its owner\'s hand.',
        aspects: ['cunning', 'heroism'],
        traits: ['force', 'jedi', 'new republic', 'spectre'],
        types: ['unit'],
        setId: {
            set: 'SKY',
            number: 210
        },
        unique: true,
        arena: 'ground',
        internalName: 'ezra-bridger#follow-the-light'
    }),
    buildMockCard({
        title: 'Luke Skywalker',
        subtitle: 'See You Around, Kid',
        cost: 3,
        power: 1,
        hp: 3,
        hasNonKeywordAbility: true,
        keywords: ['bolster 2'],
        text: 'Bolster 2\nWhen Played: Choose an arena. Exhaust each other unit in that arena.\nWhen the regroup phase starts: Defeat this unit.',
        aspects: ['cunning', 'heroism'],
        traits: ['force', 'jedi'],
        types: ['unit'],
        setId: {
            set: 'SKY',
            number: 212
        },
        unique: true,
        arena: 'ground',
        internalName: 'luke-skywalker#see-you-around-kid'
    }),
    buildMockCard({
        title: 'Leia Organa',
        subtitle: 'Strong in the Force',
        cost: 5,
        power: 3,
        hp: 3,
        hasNonKeywordAbility: true,
        text: 'When Played: You may inherit Force (purge another Force card from your discard pile). If you do, return a non-leader unit to its owner\'s hand.',
        aspects: ['cunning', 'heroism'],
        traits: ['force'],
        types: ['unit'],
        setId: {
            set: 'SKY',
            number: 215
        },
        unique: true,
        arena: 'ground',
        internalName: 'leia-organa#strong-in-the-force'
    }),
    buildMockCard({
        title: 'Leia\'s Lightsaber',
        subtitle: 'Finish My Journey',
        cost: 2,
        power: 2,
        upgradePower: 2,
        hp: 1,
        upgradeHp: 1,
        hasNonKeywordAbility: true,
        text: 'Attach to a non-Vehicle unit.\nWhen Played: If attached unit is Rey or Leia Organa, you may attack with her. During this attack, she deals combat damage before the defending unit.',
        aspects: ['cunning', 'heroism'],
        traits: ['item', 'weapon', 'lightsaber'],
        types: ['upgrade'],
        setId: {
            set: 'SKY',
            number: 219
        },
        unique: true,
        internalName: 'leias-lightsaber#finish-my-journey'
    }),
    buildMockCard({
        title: 'Kylo Ren\'s Helmet',
        subtitle: 'Reforged',
        cost: 1,
        power: 0,
        upgradePower: 0,
        hp: 2,
        upgradeHp: 2,
        hasNonKeywordAbility: true,
        text: 'Attach to a non-Vehicle unit.\nAction: Play this upgrade from your discard pile (paying its cost) on a unit named Kylo Ren.',
        aspects: ['villainy'],
        traits: ['item', 'armor'],
        types: ['upgrade'],
        setId: {
            set: 'SKY',
            number: 250
        },
        unique: true,
        internalName: 'kylo-rens-helmet#reforged'
    }),
    buildMockCard({
        title: 'Osha',
        subtitle: 'Reluctant Detective',
        cost: 4,
        power: 4,
        hp: 3,
        hasNonKeywordAbility: true,
        text: 'Ambush\nWhen Attack or Defense Ends: You may purge a card from a discard pile. If you do, give an Experience token to this unit. (A purged card is removed from the game.)',
        aspects: ['heroism'],
        keywords: ['ambush'],
        traits: ['force'],
        types: ['unit'],
        setId: {
            set: 'SKY',
            number: 257
        },
        unique: true,
        arena: 'ground',
        internalName: 'osha#reluctant-detective'
    }),
    // -------- End Mock Cards --------
];

// -------- Begin Mock Reprints --------
// For cards already in the official data that are reprinted in an upcoming (mocked) set.
// Instead of a buildMockCard entry - which would shadow the official card data and drop
// the real card's other printings - the new set code is grafted onto the official card's
// setCodes, so the real stats and the existing card implementation are reused as-is.
// A set the official data does not have yet counts as the newest, so the reprint becomes the card's `setId`.
const mockReprints = [
];
// -------- End Mock Reprints --------

/** @param {{ title: string, subtitle: string?, hasNonKeywordAbility: boolean, cost: number?, hp: number?, arena?: string, unique: boolean, upgradeHp: number?, upgradePower: number?, aspects: string[]?, traits: string[]?, keywords: string[]?, types: string[], setId: { set: string, number: number }, internalName: string, text: string?, deployBox: string?, epicAction: string?, backSideTitle: string?, backSideSubtitle: string?, backSideTraits: string[]?, backSideAspects: string[]? }} cardData */
function buildMockCard(cardData) {
    let textElements = [];
    let keywords = [];
    if (cardData.keywords) {
        const capitalizedKeywords = cardData.keywords?.map((keyword) => keyword.charAt(0).toUpperCase() + keyword.slice(1));
        textElements.push(...capitalizedKeywords);

        // grab the first token for cases like "restore 1"
        keywords.push(...cardData.keywords.map((keyword) => keyword.split(' ')[0]));
    }
    if (cardData.hasNonKeywordAbility) {
        textElements.push('mock ability text');
    }

    const abilityText = textElements.join('\n');
    let deployBox = null;
    let text = '';
    if (cardData.types.includes('leader')) {
        deployBox = abilityText;
    } else {
        text = abilityText;
    }

    if (cardData.text != null) {
        text = cardData.text;
    }

    if (cardData.deployBox != null) {
        deployBox = cardData.deployBox;
    }

    const data = {
        title: cardData.title,
        subtitle: cardData.subtitle || '',
        cost: cardData.cost ?? null,
        hp: cardData.hp ?? null,
        power: cardData.power ?? null,
        text,
        deployBox,
        epicAction: cardData.epicAction ?? '',
        unique: cardData.unique,
        rules: null,
        upgradePower: cardData.upgradePower ?? null,
        upgradeHp: cardData.upgradeHp ?? null,
        id: cardData.internalName + '-id',
        aspects: cardData.aspects || [],
        traits: cardData.traits || [],
        keywords,
        types: cardData.types,
        setId: cardData.setId,
        internalName: cardData.internalName,
        arena: cardData.arena || null,
    };

    // Optional back-side attributes for leaders whose deployed side differs from the leader side.
    if (cardData.backSideTitle != null) {
        data.backSideTitle = cardData.backSideTitle;
    }
    if (cardData.backSideSubtitle != null) {
        data.backSideSubtitle = cardData.backSideSubtitle;
    }
    if (cardData.backSideTraits != null) {
        data.backSideTraits = cardData.backSideTraits;
    }
    if (cardData.backSideAspects != null) {
        data.backSideAspects = cardData.backSideAspects;
    }

    if (!data.types.includes('token')) {
        // Don't set this property for tokens
        data.setCodes = [cardData.setId];
    }

    return data;
}

function buildSetStr(card) {
    return `${card.setId.set}_${card.setId.number}`;
}

function addMockCards(cards) {
    const mockCardsById = new Map();
    const mockCardNames = [];

    const allCards = [];

    for (const card of mockCards) {
        mockCardsById.set(buildSetStr(card), card);
        mockCardNames.push(card.internalName);
        allCards.push(card);
    }

    for (const card of cards) {
        const setStr = buildSetStr(card);
        if (mockCardsById.has(setStr)) {
            // uncomment the below to emit a log line for each mock card that is now in the official data
            // console.log(color(`\nCard '${setStr}' found in official data. The mock can now be safely removed from mockdata.js`, 'yellow'));

            continue;
        }

        allCards.push(card);
    }

    applyMockReprints(allCards);

    return { mockCardNames, cards: allCards };
}

/** @param {Array<{ internalName: string, setCodes?: { set: string, number: number }[], setId: { set: string, number: number } }>} allCards */
function applyMockReprints(allCards) {
    for (const reprint of mockReprints) {
        const matches = allCards.filter((card) => card.internalName === reprint.internalName);

        if (matches.length === 0) {
            console.log(`\nWARNING: mock reprint target '${reprint.internalName}' not found in card data. Check the internalName.`);
            continue;
        }

        let patchedCount = 0;
        for (const card of matches) {
            if (!card.setCodes) {
                card.setCodes = [card.setId];
            }

            if (card.setCodes.some((setCode) => setCode.set === reprint.setId.set && setCode.number === reprint.setId.number)) {
                continue;
            }

            card.setCodes.push(reprint.setId);
            patchedCount++;
        }

        if (patchedCount === 0) {
            console.log(`\nMock reprint '${reprint.internalName}' (${buildSetStr(reprint)}) found in official data. The mock reprint can now be safely removed from mockdata.js`);
        }
    }
}

module.exports = { addMockCards };