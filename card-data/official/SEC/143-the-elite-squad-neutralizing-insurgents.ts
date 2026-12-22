// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9532fbee1a270e15
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2221908324',
    title: 'The Elite Squad',
    subtitle: 'Neutralizing Insurgents',
    type: 'unit',
    unique: true,
    cost: 8,
    power: 6,
    hp: 8,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['imperial', 'trooper'],
    keywords: ['grit'],
    text: 'Grit\nWhen Played/When damage is dealt to this unit: You may deal 2 damage to another <uq> (unique) unit.',
    printings: [
        { set: 'SEC', number: 143 },
    ],
});
