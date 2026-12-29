// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: da46bbf36abd25d1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8332320550',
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
        { set: 'IBH', number: 4 },
    ],
});
