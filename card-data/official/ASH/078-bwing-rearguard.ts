// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2db14167e7d2813e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6295199019',
    title: 'B-Wing Rearguard',
    translatedTitles: { de: 'B-Flügler-Nachhut', es: 'Ala–B de retaguardia', fr: 'B-Wing de l\'Arrière-Garde', it: 'Ala-B di Retroguardia' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 5,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['fighter', 'rebel', 'vehicle'],
    keywords: ['sentinel'],
    text: 'While you control a ground unit, this unit gains Sentinel. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'ASH', number: 78 },
    ],
});
