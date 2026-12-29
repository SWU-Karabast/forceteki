// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 638ca10ab637bc72
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1700178112',
    title: 'Admiral Holdo',
    subtitle: 'We Are the Spark',
    translatedTitles: { es: 'Almirante Holdo', fr: 'Amiral Holdo', it: 'Ammiraglia Holdo' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 3,
    hp: 7,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['official', 'resistance'],
    keywords: [],
    text: 'Draw 1 more card during the regroup phase.',
    printings: [
        { set: 'IC27', number: 38 },
    ],
});
