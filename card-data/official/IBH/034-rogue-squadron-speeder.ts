// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 940e93160aeddb27
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7295383567',
    title: 'Rogue Squadron Speeder',
    translatedTitles: { de: 'Gleiter der Renegaten-Staffel', es: 'Deslizador del Escuadrón Pícaro', fr: 'Speeder de l\'Escadron Rogue', it: 'Speeder della Squadriglia Rogue' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 5,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['rebel', 'speeder', 'vehicle'],
    keywords: ['raid'],
    text: 'Raid 1 (This unit gets +1/+0 while attacking.)',
    printings: [
        { set: 'IBH', number: 34 },
    ],
});
