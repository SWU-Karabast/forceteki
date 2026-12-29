// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2b3697122421c4d8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4005041069',
    title: 'Covert Veteran',
    translatedTitles: { de: 'Veteran des Verstecks', es: 'Veterano del escondrijo', fr: 'Vétéran Clandestin', it: 'Veterano Sotto Copertura' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['mandalorian'],
    keywords: ['hidden'],
    text: 'Hidden (This unit can\'t be attacked if it was played this phase.)',
    printings: [
        { set: 'ASH', number: 249 },
    ],
});
