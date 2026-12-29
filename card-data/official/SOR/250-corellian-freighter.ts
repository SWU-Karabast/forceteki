// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0f12713a76c89afb
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6385228745',
    title: 'Corellian Freighter',
    translatedTitles: { de: 'Corellianischer Frachter', es: 'Carguero corelliano', fr: 'Cargo Corellien', it: 'Mercantile Corelliano' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 4,
    arena: 'space',
    aspects: [],
    traits: ['transport', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SOR', number: 250 },
        { set: 'JTL', number: 258 },
    ],
});
