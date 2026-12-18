// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f096de198684ceb6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2102850055',
    title: 'Ezra Bridger',
    subtitle: 'It\'s Now or Never',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['force', 'jedi', 'rebel', 'spectre'],
    keywords: ['saboteur'],
    text: 'When a friendly unit\'s attack ends: If it dealt 3 or more combat damage to a base, you may exhaust this leader. If you do, give an Advantage token to a different unit.',
    deployBox: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)\nWhen a friendly unit\'s attack ends: If it dealt 3 or more combat damage to a base, you may give an Advantage token to a different unit.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'ASH', number: 13 },
    ],
});
