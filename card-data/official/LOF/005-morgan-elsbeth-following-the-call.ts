// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b9915d64dbde9f57
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5045607736',
    title: 'Morgan Elsbeth',
    subtitle: 'Following the Call',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['force', 'imperial', 'night'],
    keywords: [],
    text: 'Action [Exhaust]: Choose a friendly unit that attacked this phase. Play a unit from your hand that shares a keyword with the chosen unit. It costs 1 resource less.',
    deployBox: 'On Attack: The next unit you play this phase costs 1 resource less if it shares a keyword with a friendly unit.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'LOF', number: 5 },
    ],
});
