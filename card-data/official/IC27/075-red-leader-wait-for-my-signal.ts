// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 20a6636c519540c3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6147099585',
    title: 'Red Leader',
    subtitle: 'Wait For My Signal',
    translatedTitles: { de: 'Rot Eins', es: 'Jefe Rojo', it: 'Capo Rosso' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'space',
    aspects: ['command', 'heroism'],
    traits: ['fighter', 'rebel', 'vehicle'],
    keywords: ['restore', 'sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nRestore 2 (When this unit attacks, heal 2 damage from your base.)',
    printings: [
        { set: 'IC27', number: 75 },
    ],
});
