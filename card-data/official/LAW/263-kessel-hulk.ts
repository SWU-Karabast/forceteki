// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e323ec63ef4235ae
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1961735633',
    title: 'Kessel Hulk',
    translatedTitles: { de: 'Kessel-Schwertransporter', es: 'Nave lastrada de Kessel', fr: 'Mastodonte de Kessel', it: 'Colosso di Kessel' },
    type: 'unit',
    cost: 7,
    power: 5,
    hp: 7,
    arena: 'space',
    aspects: [],
    traits: ['transport', 'underworld', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'LAW', number: 263 },
    ],
});
