// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b79f07352d1b0fca
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4631297392',
    title: 'Devastator',
    subtitle: 'Inescapable',
    translatedTitles: { es: 'Devastador' },
    type: 'unit',
    unique: true,
    cost: 10,
    power: 10,
    hp: 10,
    arena: 'space',
    aspects: ['command', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: ['overwhelm', 'sentinel'],
    text: 'Sentinel\nOverwhelm\nWhen Played: You may deal damage to a unit equal to the number of resources you control.',
    printings: [
        { set: 'SOR', number: 90 },
    ],
});
