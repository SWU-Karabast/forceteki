// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5b50d98b9bfd1485
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5488386689',
    title: 'Jade Squadron Patrol',
    translatedTitles: { de: 'Patrouille der Jade-Staffel', es: 'Patrulla del Escuadrón Jade', fr: 'Patrouille de l\'Escadron Jade', it: 'Pattuglia della Squadriglia Jade' },
    type: 'unit',
    cost: 6,
    power: 6,
    hp: 6,
    arena: 'space',
    aspects: ['heroism', 'vigilance'],
    traits: ['fighter', 'resistance', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SEC', number: 49 },
    ],
});
