// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c86512bc5704c208
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9315814672',
    title: 'Bo-Katan Kryze',
    subtitle: 'Reclaiming Mandalore',
    type: 'leader',
    unique: true,
    cost: 10,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['mandalorian'],
    keywords: [],
    text: 'Action [2 resources, Exhaust]: If you control a unit in each arena, create a Mandalorian token.',
    deployBox: 'Other friendly Mandalorian units get +1/+0.\nOn Attack: If you control a unit in each arena, create a Mandalorian token.',
    epicAction: 'Epic Action: If the number of resources you control plus the number of friendly Mandalorian units is 10 or more, deploy this leader.',
    printings: [
        { set: 'ASH', number: 10 },
    ],
});
