// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 719d9f4a5f808665
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1039828081',
    title: 'Calculating MagnaGuard',
    translatedTitles: { de: 'Berechnender Magna-Wächter', es: 'Magnaguardia calculador', fr: 'Magna Garde Calculateur', it: 'Gran Guardia Calcolatrice' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['droid', 'separatist'],
    keywords: ['sentinel'],
    text: 'When Played/When a friendly unit is defeated: This unit gains Sentinel for this phase. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'TWI', number: 33 },
    ],
});
