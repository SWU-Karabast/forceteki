// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4a8282cace5bf904
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5202422065',
    title: 'Tempest Lieutenant',
    translatedTitles: { de: 'Tempest-Lieutenant', es: 'Teniente de la Fuerza Tempestad', fr: 'Lieutenant Force Tempest', it: 'Tenente della Forza Tempest' },
    type: 'unit',
    cost: 2,
    power: 3,
    hp: 2,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['imperial', 'trooper'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'ASH', number: 143 },
    ],
});
