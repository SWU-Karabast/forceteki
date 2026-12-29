// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b8e88a22c99d2568
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9831674351',
    title: 'Boba Fett',
    subtitle: 'Any Methods Necessary',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['bounty hunter', 'pilot', 'underworld'],
    keywords: [],
    text: 'When you deal non-combat damage: You may exhaust this leader. If you do, deal 1 indirect damage to a player. (That player assigns 1 unpreventable damage among their base and units.)',
    deployBox: '\nAttached unit is a leader unit.\nWhen deployed as an upgrade: Deal up to 4 damage divided as you choose among any number of units.\n',
    epicAction: 'Epic Action: If you control 6 or more resources, choose one:\nDeploy this leader.\nDeploy this leader as an upgrade on a friendly Vehicle unit without a Pilot on it.',
    printings: [
        { set: 'JTL', number: 9 },
    ],
});
