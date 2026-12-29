// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 582d88930323d7d4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2800918480',
    title: 'Soldier of the 501st',
    translatedTitles: { de: 'Soldat der 501.', es: 'Soldado de la 501', fr: 'Soldat de la 501e', it: 'Soldato della 501a' },
    type: 'unit',
    cost: 1,
    power: 1,
    hp: 3,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['clone', 'republic', 'trooper'],
    keywords: ['raid'],
    text: 'Raid 1 (This unit gets +1/+0 while attacking.)',
    printings: [
        { set: 'TWI', number: 141 },
    ],
});
