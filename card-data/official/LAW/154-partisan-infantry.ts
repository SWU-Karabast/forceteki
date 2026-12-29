// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 63444432f3d63048
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2643432708',
    title: 'Partisan Infantry',
    translatedTitles: { de: 'Partisanen-Infanterist', es: 'Infantería partisana', fr: 'Infanterie Partisane', it: 'Fanteria Partigiana' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['command'],
    traits: ['rebel', 'trooper'],
    keywords: ['raid'],
    text: 'Raid 1 (This unit gets +1/+0 while attacking.)',
    printings: [
        { set: 'LAW', number: 154 },
    ],
});
