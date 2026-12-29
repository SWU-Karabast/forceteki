// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 51be712e67a163ab
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6270777752',
    title: 'Millennium Falcon',
    subtitle: 'Bucket of Bolts',
    translatedTitles: { de: 'Millennium Falke', es: 'Halcón Milenario', fr: 'Faucon Millenium' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 5,
    hp: 6,
    arena: 'space',
    aspects: ['cunning', 'heroism'],
    traits: ['rebel', 'transport', 'vehicle'],
    keywords: [],
    text: 'When Played: If your base has more damage on it than an enemy base, ready this unit.',
    printings: [
        { set: 'IBH', number: 31 },
        { set: 'IC27', number: 164 },
    ],
});
