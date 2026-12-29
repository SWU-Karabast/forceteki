// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4090626720e7814d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8168014484',
    title: 'Arena Reek',
    subtitle: 'Lumbering Beast',
    translatedTitles: { de: 'Reek in der Arena', es: 'Reek del coliseo', fr: 'Reek dans l\'Arène', it: 'Reek dell\'Arena' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['creature'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'TS26', number: 44 },
    ],
});
