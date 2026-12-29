// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b72eccadd80352bb
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0874389236',
    title: 'Imperial Occupier',
    translatedTitles: { de: 'Imperialer Besatzungstrupp', es: 'Fuerza de ocupación imperial', fr: 'Occupant Impérial', it: 'Occupante Imperiale' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 2,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['imperial', 'trooper'],
    keywords: [],
    text: 'When Defeated: Create a Spy token.',
    printings: [
        { set: 'SEC', number: 132 },
    ],
});
