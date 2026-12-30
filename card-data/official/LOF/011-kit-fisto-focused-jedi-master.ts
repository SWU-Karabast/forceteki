// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f8a9bdfacd8c8703
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3822427538',
    title: 'Kit Fisto',
    subtitle: 'Focused Jedi Master',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 1,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['force', 'jedi', 'republic'],
    keywords: ['saboteur'],
    text: 'Action [1 resource, Exhaust]: If you attacked with a Jedi unit this phase, deal 2 damage to a unit.',
    deployBox: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)\nThis unit gets +1/+0 for each other friendly Jedi unit.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'LOF', number: 11 },
    ],
});
