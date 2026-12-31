// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: aaa83c3b9cc3a8dc
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8600121285',
    title: 'IG-88',
    subtitle: 'Ruthless Bounty Hunter',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 5,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['bounty hunter', 'droid', 'underworld'],
    keywords: ['raid'],
    text: 'Action [Exhaust]: Attack with a unit. If you control more units than the defending player, the attacker gets +1/+0 for this attack.',
    deployBox: 'Each other friendly unit gains Raid 1. (They get +1/+0 while attacking.)',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'SOR', number: 12 },
    ],
});
