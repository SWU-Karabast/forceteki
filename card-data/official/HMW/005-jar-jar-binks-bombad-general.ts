// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9ca87e7be83e44e2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5606867456',
    title: 'Jar Jar Binks',
    subtitle: 'Bombad General',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['gungan'],
    keywords: ['shielded'],
    text: 'Action [1 resource, Exhaust]: If you gave a token upgrade to a unit this phase, deal 1 damage to a unit and heal 1 damage from a base.',
    deployBox: 'Shielded (When you deploy this leader, give a Shield token to him.)\nOn Attack: If you gave a token upgrade to a unit this phase, you may deal 1 damage to a unit and heal 1 damage from a base.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'HMW', number: 5 },
    ],
});
