// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 98fc98516daeaa30
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2679690589',
    title: 'Lepi Lookout',
    translatedTitles: { de: 'Lepi-Ausguck', es: 'Vigía lepi', fr: 'Guetteur Lepi', it: 'Vedetta Lepi' },
    type: 'unit',
    cost: 2,
    power: 3,
    hp: 1,
    arena: 'ground',
    aspects: ['command', 'vigilance'],
    traits: ['underworld'],
    keywords: ['overwhelm', 'shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to it.)\nOverwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'LAW', number: 38 },
    ],
});
