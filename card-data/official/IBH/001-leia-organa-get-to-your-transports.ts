// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: cde6c97e81c14e97
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9970912404',
    title: 'Leia Organa',
    subtitle: 'Get to Your Transports!',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 7,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['official', 'rebel'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: Heal 1 damage from a friendly unit.',
    deployBox: 'On Attack: Heal 1 damage from a friendly unit and 1 damage from another friendly unit.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader. (Flip her, ready her, and move her to the ground arena.)',
    printings: [
        { set: 'IBH', number: 1 },
    ],
});
