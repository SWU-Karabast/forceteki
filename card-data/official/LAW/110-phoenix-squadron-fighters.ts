// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a33d07e267e07f7c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8025566663',
    title: 'Phoenix Squadron Fighters',
    translatedTitles: { de: 'Jäger der Phönix-Staffel', es: 'Cazas del Escuadrón Fénix', fr: 'Chasseurs de l\'Escadron Phoenix', it: 'Caccia della Squadriglia Phoenix' },
    type: 'unit',
    cost: 8,
    power: 6,
    hp: 6,
    arena: 'space',
    aspects: ['heroism', 'vigilance'],
    traits: ['fighter', 'rebel', 'vehicle'],
    keywords: [],
    text: 'This unit costs 1 resource less to play for each friendly damaged unit.',
    printings: [
        { set: 'LAW', number: 110 },
    ],
});
