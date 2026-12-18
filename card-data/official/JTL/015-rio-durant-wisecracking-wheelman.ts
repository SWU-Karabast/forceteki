// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: bb107603cf9048c6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8656409691',
    title: 'Rio Durant',
    subtitle: 'Wisecracking Wheelman',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 5,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['pilot', 'underworld'],
    keywords: ['saboteur'],
    text: 'Action [1 resource, Exhaust]: Attack with a space unit. It gets +1/+0 and gains Saboteur for this attack. (Ignore Sentinel and defeat the defender\'s Shields.)',
    deployBox: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender’s Shields.)\nAttached unit is a leader unit. It gains Saboteur. If it’s a Transport, it also gets +1/+0.\n',
    epicAction: 'Epic Action: If you control 5 or more resources, choose one:\nDeploy this leader.\nDeploy this leader as an upgrade on a friendly Vehicle unit without a Pilot on it.',
    printings: [
        { set: 'JTL', number: 15 },
    ],
});
