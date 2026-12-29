// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b032e0a70d94c029
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6404471739',
    title: 'Senatorial Corvette',
    translatedTitles: { de: 'Senatorenkorvette', es: 'Corbeta senatorial', fr: 'Corvette Sénatoriale', it: 'Corvetta Senatoriale' },
    type: 'unit',
    cost: 5,
    power: 5,
    hp: 4,
    arena: 'space',
    aspects: ['aggression', 'heroism'],
    traits: ['capital ship', 'republic', 'vehicle'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)\nWhen Defeated: Each opponent discards a card from their hand.',
    printings: [
        { set: 'TWI', number: 148 },
    ],
});
