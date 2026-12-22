// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 577f32e353456a46
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3428873373',
    title: 'Saw Gerrera',
    subtitle: 'Bring Down the Empire',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['aggression', 'command'],
    traits: ['rebel'],
    keywords: ['overwhelm'],
    text: 'Action [Exhaust]: Attack with a unit. It gets +2/+0 and gains Overwhelm for this attack. After completing this attack, defeat it.',
    deployBox: 'When Attack Ends: If this unit survived, you may attack with another unit. It gets +2/+0 and gains Overwhelm for this attack. After completing this attack, defeat it.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'LAW', number: 1 },
    ],
});
