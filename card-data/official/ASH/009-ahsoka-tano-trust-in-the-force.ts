// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e7a066d3f04a7d14
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3086126864',
    title: 'Ahsoka Tano',
    subtitle: 'Trust in the Force',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['force', 'jedi'],
    keywords: ['support'],
    text: 'Action [Exhaust]: Choose a unit with less power than a friendly unit. It gets +2/+0 for this phase.',
    deployBox: 'Support (When you deploy this leader, you may attack with another unit. It gains this unit\'s other abilities for this attack.)\nOn Attack: You may give a unit with less power than this unit +2/+0 for this phase.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'ASH', number: 9 },
    ],
});
