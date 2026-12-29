// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f3f11a5b054f85d5
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3272995563',
    title: 'In the Heat of Battle',
    translatedTitles: { de: 'In der Hitze des Gefechts', es: 'En el fragor de la batalla', fr: 'Au Cœur de la Bataille', it: 'Nel Vivo della Battaglia' },
    type: 'event',
    cost: 2,
    aspects: ['vigilance'],
    traits: ['disaster'],
    keywords: ['saboteur', 'sentinel'],
    text: 'Each unit gains Sentinel and loses Saboteur for this phase.',
    printings: [
        { set: 'JTL', number: 77 },
    ],
});
