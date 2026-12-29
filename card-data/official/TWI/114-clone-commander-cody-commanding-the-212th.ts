// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9882a3b4311a3d7b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9017877021',
    title: 'Clone Commander Cody',
    subtitle: 'Commanding the 212th',
    type: 'unit',
    unique: true,
    cost: 5,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['command'],
    traits: ['clone', 'republic', 'trooper'],
    keywords: ['coordinate', 'overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nCoordinate — Each other friendly unit gets +1/+1 and gains Overwhelm. (Gain this ability while you control 3 or more units.)',
    printings: [
        { set: 'TWI', number: 114 },
    ],
});
