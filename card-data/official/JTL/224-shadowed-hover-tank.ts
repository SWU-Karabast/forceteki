// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 49e4ba9d13fc41d8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8776260462',
    title: 'Shadowed Hover Tank',
    translatedTitles: { de: 'Umbaranischer Schwebepanzer', es: 'Aerotanque ofuscado', fr: 'Char à Sustentation Caché', it: 'Carro a Repulsione Oscurato' },
    type: 'unit',
    cost: 4,
    power: 5,
    hp: 3,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['fringe', 'tank', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'JTL', number: 224 },
    ],
});
