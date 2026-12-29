// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5a74eba630ffc43e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8845408332',
    title: 'Millennium Falcon',
    subtitle: 'Get Out And Push',
    translatedTitles: { de: 'Millennium Falke', es: 'Halcón Milenario', fr: 'Faucon Millenium' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'space',
    aspects: ['heroism'],
    traits: ['rebel', 'transport', 'vehicle'],
    keywords: [],
    text: 'You may play or deploy 1 additional Pilot on this unit.\nThis unit gets +1/+0 for each Pilot on it.',
    printings: [
        { set: 'JTL', number: 249 },
    ],
});
