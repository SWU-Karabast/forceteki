// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7cfc2e05dab76d96
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6769342445',
    title: 'Jango Fett',
    subtitle: 'Renowned Bounty Hunter',
    type: 'unit',
    unique: true,
    cost: 4,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['bounty hunter', 'underworld'],
    keywords: ['bounty', 'overwhelm'],
    text: 'While attacking a unit with a Bounty, this unit gets +3/+0 and gains Overwhelm.\nWhen Attack Ends:: If the defending unit was defeated, draw a card.',
    printings: [
        { set: 'SHD', number: 138 },
    ],
});
