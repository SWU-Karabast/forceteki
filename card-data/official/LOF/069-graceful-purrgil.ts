// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f8cc936cc8b9eff9
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9213315483',
    title: 'Graceful Purrgil',
    translatedTitles: { de: 'Majestätischer Purrgil', es: 'Purrgil grácil', fr: 'Purrgil Gracieux', it: 'Purrgil Leggiadro' },
    type: 'unit',
    cost: 5,
    power: 2,
    hp: 7,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['creature'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'LOF', number: 69 },
    ],
});
