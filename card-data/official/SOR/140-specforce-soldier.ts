// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d99dd123d1da3087
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9070397522',
    title: 'SpecForce Soldier',
    translatedTitles: { de: 'SpecForce-Soldat', es: 'Soldado de las Fuerzas Especiales', fr: 'Soldat des Forces Spéciales', it: 'Soldato delle SpecForce' },
    type: 'unit',
    cost: 1,
    power: 2,
    hp: 2,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['rebel', 'trooper'],
    keywords: [],
    text: 'When Played: A unit loses Sentinel for this phase.',
    printings: [
        { set: 'SOR', number: 140 },
    ],
});
