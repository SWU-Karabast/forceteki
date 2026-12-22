// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f531de24a0d8324a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9334480612',
    title: 'Boba Fett',
    subtitle: 'Daimyo',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['underworld'],
    keywords: [],
    text: 'When you play a unit that has 1 or more keywords: You may exhaust this leader. If you do, give a friendly unit +1/+0 for this phase.',
    deployBox: 'Each other friendly unit that has 1 or more keywords gets +1/+0.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'SHD', number: 8 },
    ],
});
