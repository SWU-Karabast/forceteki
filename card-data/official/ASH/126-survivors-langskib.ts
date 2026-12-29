// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 23df4e74038d0b03
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3777155291',
    title: 'Survivors\' Langskib',
    translatedTitles: { de: 'Langskib der Überlebenden', es: 'Esquife de supervivientes', fr: 'Dériveur des Survivants', it: 'Langskib dei Sopravvissuti' },
    type: 'unit',
    cost: 4,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['command'],
    traits: ['mandalorian', 'speeder', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'ASH', number: 126 },
    ],
});
