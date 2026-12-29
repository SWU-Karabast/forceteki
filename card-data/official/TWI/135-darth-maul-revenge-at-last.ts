// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a4b9fe55024aa4e2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8613680163',
    title: 'Darth Maul',
    subtitle: 'Revenge At Last',
    translatedTitles: { fr: 'Dark Maul' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['force', 'sith'],
    keywords: [],
    text: 'This unit can attack 2 units instead of 1. (This unit deals its combat damage to both defenders and they both deal their combat damage to this unit. All damage is dealt simultaneously.)',
    printings: [
        { set: 'TWI', number: 135 },
    ],
});
