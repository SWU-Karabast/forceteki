// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c3a8036bd9cdf222
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7751685516',
    title: 'System Patrol Craft',
    translatedTitles: { de: 'Patrouillenschiff', es: 'Patrullera de sistemas', fr: 'Patrouilleur de Système', it: 'Navetta di Pattuglia del Sistema' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 4,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['fighter', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SOR', number: 66 },
        { set: 'SHD', number: 63 },
    ],
});
