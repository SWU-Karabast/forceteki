// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7c57a5e7baf9dcf8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1109370851',
    title: 'Sundari Gauntlet',
    translatedTitles: { de: 'Sundari-Gauntlet', es: 'Guantelete de Sundari', fr: 'Gauntlet de Sundari', it: 'Gauntlet di Sundari' },
    type: 'unit',
    cost: 5,
    power: 6,
    hp: 5,
    arena: 'space',
    aspects: ['aggression', 'command'],
    traits: ['mandalorian', 'transport', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nOn Defense: Deal 1 damage to your base.',
    printings: [
        { set: 'TS26', number: 24 },
    ],
});
