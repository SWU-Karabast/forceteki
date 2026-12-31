// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 612e0ed7df79e24d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9738208208',
    title: 'Han Solo',
    subtitle: 'I Got a Really Good Feeling',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['underworld'],
    keywords: ['saboteur'],
    text: 'Action [Exhaust, defeat a friendly token]: Deal 1 damage to a unit.',
    deployBox: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)\nOn Attack: Defeat any number of friendly tokens. Deal damage to a unit equal to the number of tokens defeated this way.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'LAW', number: 17 },
    ],
});
