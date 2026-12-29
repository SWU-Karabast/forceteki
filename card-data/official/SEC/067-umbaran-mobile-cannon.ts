// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2c3f26039653f308
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8495959027',
    title: 'Umbaran Mobile Cannon',
    translatedTitles: { de: 'Umbaranisches mobiles Geschütz', es: 'Cañón móvil umbarano', fr: 'Canon Mobile Umbaran', it: 'Cannone Mobile Umbarano' },
    type: 'unit',
    cost: 6,
    power: 7,
    hp: 3,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['fringe', 'vehicle', 'walker'],
    keywords: [],
    text: 'The first time this unit would take damage each phase, prevent that damage.',
    printings: [
        { set: 'SEC', number: 67 },
    ],
});
