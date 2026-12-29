// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 729f1a575af31fe2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8705682181',
    title: 'Canto Bight Security',
    translatedTitles: { de: 'Sicherheitsdienst von Canto Bight', es: 'Seguridad de Canto Bight', fr: 'Sécurité de Canto Bight', it: 'Sicurezza di Canto Bight' },
    type: 'unit',
    cost: 5,
    power: 3,
    hp: 5,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['fringe'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nOn Defense: Create a Credit token.',
    printings: [
        { set: 'LAW', number: 121 },
    ],
});
