// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d57e3e1139c7d7b1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7495752423',
    title: 'Green Squadron A-Wing',
    translatedTitles: { de: 'A-Flügler der Grün-Staffel', es: 'Ala-A del Escuadrón Verde', fr: 'A-Wing de l\'Escadron Vert', it: 'Ala-A della Squadriglia Verde' },
    type: 'unit',
    cost: 2,
    power: 1,
    hp: 3,
    arena: 'space',
    aspects: ['aggression', 'heroism'],
    traits: ['fighter', 'rebel', 'vehicle'],
    keywords: ['raid'],
    text: 'Raid 2 (This unit gets +2/+0 while attacking.)',
    printings: [
        { set: 'SOR', number: 141 },
    ],
});
