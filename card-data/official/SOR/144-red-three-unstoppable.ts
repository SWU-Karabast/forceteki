// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8e533df9ee0c6e09
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8995892693',
    title: 'Red Three',
    subtitle: 'Unstoppable',
    translatedTitles: { de: 'Rot Drei', es: 'Rojo Tres', fr: 'Red Trois', it: 'Rosso Tre' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 2,
    hp: 3,
    arena: 'space',
    aspects: ['aggression', 'heroism'],
    traits: ['fighter', 'rebel', 'vehicle'],
    keywords: ['raid'],
    text: 'Raid 1 (This unit gets +1/+0 while attacking.)\nEach other friendly Heroism unit gains Raid 1.',
    printings: [
        { set: 'SOR', number: 144 },
    ],
});
