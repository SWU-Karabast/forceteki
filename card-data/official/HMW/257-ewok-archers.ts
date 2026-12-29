// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 96d64af05df22eb4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0743602026',
    title: 'Ewok Archers',
    translatedTitles: { de: 'Ewok-Bogenschützen', es: 'Arqueros ewok', fr: 'Archers Ewoks', it: 'Arcieri Ewok' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['ewok'],
    keywords: ['ambush'],
    text: 'While you control another unit that costs 3 or less, this unit gains Ambush. (When you play this unit, it may attack an enemy unit.)',
    printings: [
        { set: 'HMW', number: 257 },
    ],
});
