// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 111300f727ca15bd
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5172213537',
    title: 'Circuit Challenger',
    translatedTitles: { de: 'Rennstrecken-Bolide', es: 'Aspirante al premio del circuito', fr: 'Challenger du Circuit', it: 'Sfidante del Circuito' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['speeder', 'vehicle'],
    keywords: ['ambush'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)',
    printings: [
        { set: 'LAW', number: 255 },
    ],
});
