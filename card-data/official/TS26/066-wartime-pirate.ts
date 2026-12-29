// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 063e8f08186f786c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3034449380',
    title: 'Wartime Pirate',
    translatedTitles: { de: 'Piratenschiff in Kriegszeiten', es: 'Pirata en tiempos de guerra', fr: 'Pirates en Temps de Guerre', it: 'Nave Pirata Bellica' },
    type: 'unit',
    cost: 3,
    power: 4,
    hp: 4,
    arena: 'space',
    aspects: ['aggression'],
    traits: ['capital ship', 'underworld', 'vehicle'],
    keywords: [],
    text: 'On Attack: An opponent deals 1 damage to a unit.',
    printings: [
        { set: 'TS26', number: 66 },
    ],
});
