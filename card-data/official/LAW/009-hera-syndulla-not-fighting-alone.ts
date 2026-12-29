// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 25e1c72f6b26b1e8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3422452539',
    title: 'Hera Syndulla',
    subtitle: 'Not Fighting Alone',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['rebel', 'spectre', 'twi\'lek'],
    keywords: ['restore'],
    text: 'While you control 2 or more units, ignore the aspect penalties on Heroism units you play.',
    deployBox: 'Restore 1 (When this unit attacks, heal 1 damage from your base.)\nWhile you control 2 or more units, ignore the aspect penalties on Heroism units you play.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'LAW', number: 9 },
    ],
});
