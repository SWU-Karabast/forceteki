// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 957615e4446c91d7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4179470615',
    title: 'Asajj Ventress',
    subtitle: 'I Work Alone',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['bounty hunter', 'force', 'night', 'pilot'],
    keywords: ['grit'],
    text: 'Action [Exhaust]: Deal 1 damage to a friendly unit. If you do, deal 1 damage to an enemy unit in the same arena.',
    deployBox: 'Grit\nAttached unit is a leader unit. It gains Grit and: “On Attack: You may deal 1 damage to a friendly unit. If you do, deal 1 damage to an enemy unit in the same arena.”\n',
    epicAction: 'Epic Action: If you control 6 or more resources, choose one:\nDeploy this leader.\nDeploy this leader as an upgrade on a friendly Vehicle unit without a Pilot on it.',
    printings: [
        { set: 'JTL', number: 1 },
    ],
});
