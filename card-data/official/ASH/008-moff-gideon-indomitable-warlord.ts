// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b11b6f54f3ee4565
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3621912835',
    title: 'Moff Gideon',
    subtitle: 'Indomitable Warlord',
    type: 'leader',
    unique: true,
    cost: 7,
    power: 5,
    hp: 8,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: ['ambush', 'grit', 'hidden', 'overwhelm', 'saboteur', 'sentinel', 'shielded', 'support'],
    text: 'Action [Exhaust]: If a friendly Imperial unit was defeated this phase, play a unit from your hand. It costs 1 resource less.',
    deployBox: 'This unit gains each of the following keywords if it is on an Imperial unit in your discard pile: Ambush, Grit, Hidden, Overwhelm, Saboteur, Sentinel, Shielded, Support.',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
    printings: [
        { set: 'ASH', number: 8 },
    ],
});
