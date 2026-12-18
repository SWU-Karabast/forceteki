// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9bc2674295a5bbf3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6397550626',
    title: 'Luke Skywalker',
    subtitle: 'I Can Save Him',
    type: 'leader',
    unique: true,
    cost: 7,
    power: 6,
    hp: 7,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['force', 'jedi', 'rebel'],
    keywords: [],
    text: 'When a friendly unit\'s attack ends: You may exhaust this leader. If you do, heal 1 damage from that unit.',
    deployBox: 'When a friendly unit\'s attack ends: Heal 2 damage from that unit or from your base.',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
    printings: [
        { set: 'ASH', number: 5 },
    ],
});
