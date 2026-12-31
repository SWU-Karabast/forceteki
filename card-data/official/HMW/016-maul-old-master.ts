// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: bb500a614ce17a99
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1565669348',
    title: 'Maul',
    subtitle: 'Old Master',
    type: 'leader',
    unique: true,
    cost: 7,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['force', 'fringe'],
    keywords: ['shielded'],
    text: 'Action [Exhaust]: Play a unit from your hand. It costs 1 resource less. Then, defeat it. (When Played abilities resolve after the unit is defeated.)',
    deployBox: 'Shielded\nWhen Deployed: You may play a unit that was defeated this phase from your discard pile. It costs 5 resources less.',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
    printings: [
        { set: 'HMW', number: 16 },
    ],
});
