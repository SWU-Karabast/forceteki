// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 05bf242fb662c493
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1808780324',
    title: 'Sullustan Sapper',
    translatedTitles: { de: 'Sullustanischer Sprengmeister', es: 'Zapador sullustano', fr: 'Sapeur Sullustéen', it: 'Geniere Sullustano' },
    type: 'unit',
    cost: 3,
    power: 4,
    hp: 2,
    arena: 'ground',
    aspects: ['aggression', 'cunning'],
    traits: ['underworld'],
    keywords: ['ambush', 'overwhelm'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nOverwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'LAW', number: 81 },
    ],
});
