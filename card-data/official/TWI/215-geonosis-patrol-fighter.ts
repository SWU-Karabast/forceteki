// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b7dd9d5b4288c54e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3348783048',
    title: 'Geonosis Patrol Fighter',
    translatedTitles: { de: 'Geonosianischer Patrouillenjäger', es: 'Caza de patrulla de Geonosis', fr: 'Patrouilleur de Géonosis', it: 'Caccia di Pattuglia Geonosiano' },
    type: 'unit',
    cost: 5,
    power: 3,
    hp: 2,
    arena: 'space',
    aspects: ['cunning'],
    traits: ['fighter', 'separatist', 'vehicle'],
    keywords: ['exploit'],
    text: 'Exploit 2 (While playing this card, defeat up to 2 units you control. This card costs 2 resources less for each unit defeated this way.)\nWhen Played: You may return a non-leader unit that costs 3 or less to its owner\'s hand.',
    printings: [
        { set: 'TWI', number: 215 },
    ],
});
