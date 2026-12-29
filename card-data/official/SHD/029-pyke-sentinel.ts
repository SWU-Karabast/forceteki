// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c4056a228eabfc2d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2969011922',
    title: 'Pyke Sentinel',
    translatedTitles: { de: 'Pyke-Wachposten', es: 'Centinela Pyke', fr: 'Sentinelle Pyke', it: 'Sentinella dei Pyke' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['underworld'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SHD', number: 29 },
    ],
});
