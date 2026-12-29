// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9b3d33da6a42c0ae
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2947510914',
    title: 'Gungan Battle Wagon',
    translatedTitles: { de: 'Gungan-Streitwagen', es: 'Carro de batalla gungan', fr: 'Chariot de Combat Gungan', it: 'Carro da Battaglia Gungan' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: [],
    traits: ['creature', 'gungan'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'HMW', number: 226 },
    ],
});
