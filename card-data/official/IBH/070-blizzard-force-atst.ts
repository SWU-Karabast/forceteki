// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b1b8192b420d11cd
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6199578966',
    title: 'Blizzard Force AT-ST',
    translatedTitles: { de: 'AT-ST des Blizzard-Stoßtrupps', es: 'AT-ST de la Fuerza Ventisca', fr: 'TR-TT de la Force Blizzard', it: 'AT-ST della Forza Blizzard' },
    type: 'unit',
    cost: 5,
    power: 5,
    hp: 4,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'vehicle', 'walker'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'IBH', number: 70 },
    ],
});
