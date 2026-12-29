// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8051bb7d7a69bcaa
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0035741177',
    title: 'Jedi Vector',
    translatedTitles: { de: 'Jedi-Vector', es: 'Vector jedi', fr: 'Vector Jedi', it: 'Vector Jedi' },
    type: 'unit',
    cost: 2,
    power: 1,
    hp: 3,
    arena: 'space',
    aspects: ['heroism'],
    traits: ['fighter', 'jedi', 'vehicle'],
    keywords: [],
    text: 'This unit gets +1/+0 if you control another Jedi unit and +1/+0 if you control a Lightsaber upgrade.',
    printings: [
        { set: 'LOF', number: 244 },
    ],
});
