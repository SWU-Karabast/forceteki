// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b437568ba1e03b3c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5573238875',
    title: 'Jedi Sentinel',
    translatedTitles: { de: 'Jedi-Wächterin', es: 'Centinela jedi', fr: 'Sentinelle Jedi', it: 'Sentinella Jedi' },
    type: 'unit',
    cost: 4,
    power: 5,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['force', 'jedi'],
    keywords: ['sentinel'],
    text: 'While the Force is with you, this unit gains Sentinel. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'LOF', number: 196 },
    ],
});
