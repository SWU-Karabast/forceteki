// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5b7e870b3605ac3b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6238512843',
    title: 'Republic Defense Carrier',
    type: 'unit',
    cost: 11,
    power: 6,
    hp: 7,
    arena: 'space',
    aspects: ['command', 'heroism'],
    traits: ['capital ship', 'republic', 'vehicle'],
    keywords: ['sentinel'],
    text: 'This unit costs 1 resource less to play for each unit controlled by the opponent who controls the most units.\nSentinel (Units in this arena can\'t attack your non-Sentinel units or your base.)',
    printings: [
        { set: 'TWI', number: 98 },
    ],
});
