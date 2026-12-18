// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c06c23aa41ab33bf
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6595435691',
    title: 'Poggle the Lesser',
    subtitle: 'Let the Executions Begin',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 1,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['official', 'separatist'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: Ready a friendly Creature unit and deal 1 damage to it.',
    deployBox: 'When Deployed: Create a Beast token.\nOn Attack: You may ready a friendly Creature unit and deal 1 damage to it.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'HMW', number: 12 },
    ],
});
