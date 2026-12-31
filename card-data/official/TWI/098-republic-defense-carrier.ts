// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2ccbec89b3815d0e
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
    text: 'This unit costs 1 resource less to play for each unit controlled by the opponent who controls the most units.\nSentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'TWI', number: 98 },
    ],
});
