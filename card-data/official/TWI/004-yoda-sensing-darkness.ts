// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f94280b3b92ba303
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2847868671',
    title: 'Yoda',
    subtitle: 'Sensing Darkness',
    type: 'leader',
    unique: true,
    cost: 7,
    power: 4,
    hp: 9,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['force', 'jedi', 'republic'],
    keywords: ['restore'],
    text: 'Action [Exhaust]: If a unit left play this phase, draw a card, then put a card from your hand on the top or bottom of your deck.',
    deployBox: 'Restore 2\nWhen Deployed: You may discard a card from your deck. If you do, defeat an enemy non-leader unit that costs the same as or less than the discarded card.',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
    printings: [
        { set: 'TWI', number: 4 },
    ],
});
