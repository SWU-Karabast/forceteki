// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a56194ad2dea3ad1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4531112134',
    title: 'Kazuda Xiono',
    subtitle: 'Best Pilot in the Galaxy',
    type: 'leader',
    unique: true,
    cost: 4,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['pilot', 'resistance'],
    keywords: [],
    text: 'Action [Exhaust]: A friendly unit loses all abilities for this round. Take an extra action after this one.',
    deployBox: 'On Attack: Choose any number of friendly units. They lose all abilities for this round.\nAttached unit is a leader unit. It gains: “On Attack: Choose any number of friendly units. They lose all abilities for this round.”\n',
    epicAction: 'Epic Action: If you control 4 or more resources, choose one:\nDeploy this leader.\nDeploy this leader as an upgrade on a friendly Vehicle unit without a Pilot on it.',
    printings: [
        { set: 'JTL', number: 18 },
    ],
});
