// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e3431ebffaf34028
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4781649615',
    title: 'Boba Fett',
    subtitle: 'Krayt\'s Claw Commander',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['bounty hunter', 'underworld'],
    keywords: ['raid'],
    text: 'When a friendly Bounty Hunter unit\'s attack ends: If the defending unit was defeated, you may exhaust this leader. If you do, create a Credit token.',
    deployBox: 'Raid 1 (This unit gets +1/+0 while attacking.)\nWhen a friendly Bounty Hunter unit\'s attack ends: If the defending unit was defeated, create a Credit token.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'LAW', number: 7 },
    ],
});
