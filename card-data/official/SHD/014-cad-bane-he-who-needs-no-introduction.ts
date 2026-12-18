// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4ab5daa48014c623
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1384530409',
    title: 'Cad Bane',
    subtitle: 'He Who Needs No Introduction',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 2,
    hp: 8,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['bounty hunter', 'underworld'],
    keywords: ['raid'],
    text: 'When you play an Underworld card: You may exhaust this leader. If you do, an opponent chooses a unit they control. Deal 1 damage to it.',
    deployBox: 'Raid 2 (This unit gets +2/+0 while attacking.)\nWhen you play an Underworld card: You may choose an opponent. They choose a unit they control. Deal 2 damage to it. Use this ability only once each round.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'SHD', number: 14 },
    ],
});
