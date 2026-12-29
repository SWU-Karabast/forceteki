// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e0a4c3c2eb379706
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1606988687',
    title: 'Weequay Pirate',
    translatedTitles: { de: 'Weequay-Pirat', es: 'Pirata weequay', fr: 'Pirate Weequay', it: 'Pirata Weequay' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['underworld'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)\nWhen Played: If no resources were paid to play this unit, give an Experience token to it.',
    printings: [
        { set: 'LAW', number: 231 },
    ],
});
