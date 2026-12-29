// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9ba203cc137a6be7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0766281795',
    title: 'Luke Skywalker',
    subtitle: 'Hero of Yavin',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['force', 'pilot', 'rebel'],
    keywords: [],
    text: 'Action [Exhaust]: If you attacked with a Fighter unit this phase, deal 1 damage to a unit.',
    deployBox: '\nThis upgrade can’t be defeated by enemy card abilities.\nAttached unit is a leader unit. If it’s a Fighter, it gains: “On Attack: You may deal 3 damage to a unit.”\n',
    epicAction: 'Epic Action: If you control 6 or more resources, choose one:\nDeploy this leader.\nDeploy this leader as an upgrade on a friendly Vehicle unit without a Pilot on it.',
    printings: [
        { set: 'JTL', number: 12 },
    ],
});
