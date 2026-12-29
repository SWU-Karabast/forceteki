// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 85533619a69e13e0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0875550518',
    title: 'Grievous\'s Wheel Bike',
    translatedTitles: { de: 'Grievous\' Radgleiter', es: 'Ciclópodo de Grievous', fr: 'Moto-Roue de Grievous', it: 'Motoruota di Grievous' },
    type: 'upgrade',
    unique: true,
    cost: 4,
    power: 0,
    hp: 0,
    aspects: ['villainy'],
    traits: ['vehicle'],
    keywords: ['overwhelm'],
    text: 'While playing this upgrade on General Grievous, it costs 2 resources less to play.\nAttach to a non-Vehicle unit.\nAttached unit gains Overwhelm.',
    printings: [
        { set: 'TWI', number: 236 },
    ],
});
