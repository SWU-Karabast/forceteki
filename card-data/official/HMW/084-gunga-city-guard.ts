// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 44ffc3e4a584fc72
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1446255223',
    title: 'Gunga City Guard',
    translatedTitles: { de: 'Wache von Gunga City', es: 'Guardia de Ciudad Gunga', fr: 'Garde de la Cité Gungan', it: 'Guardia di Gunga City' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 1,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['gungan'],
    keywords: ['restore', 'shielded'],
    text: 'Restore 1\nWhile you control another Gungan unit or a Naboo base, this unit gains Shielded.',
    printings: [
        { set: 'HMW', number: 84 },
    ],
});
