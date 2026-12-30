// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 78b849c2c0b82e88
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4956378430',
    title: 'Anakin Skywalker',
    subtitle: 'Protect Her At All Costs',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['force', 'jedi', 'republic'],
    keywords: ['sentinel'],
    text: 'Action [Exhaust]: If 2 or more friendly units entered play this phase (including tokens and leaders), give a Shield token to 1 of them.',
    deployBox: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nOn Attack: Give a Shield token to another friendly unit that entered play this phase.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'TS26', number: 2 },
    ],
});
