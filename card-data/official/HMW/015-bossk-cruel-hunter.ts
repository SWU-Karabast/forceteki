// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5941394df9e9cd6b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9900684268',
    title: 'Bossk',
    subtitle: 'Cruel Hunter',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['bounty hunter', 'underworld'],
    keywords: [],
    text: 'Action [Exhaust]: Heal 1 damage from a damaged enemy unit and give a Weakness token to it.',
    deployBox: 'On Attack: You may deal 2 damage to a unit with a token upgrade on it. (Shield and Weakness tokens are token upgrades.)',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'HMW', number: 15 },
    ],
});
