// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0710b826512b09b8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2048866729',
    title: 'Iden Versio',
    subtitle: 'Inferno Squad Commander',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'trooper'],
    keywords: ['shielded'],
    text: 'Action [Exhaust]: If an enemy unit was defeated this phase, heal 1 damage from your base.',
    deployBox: 'Shielded (When you deploy this leader, give a Shield token to her.)\nWhen an enemy unit is defeated: Heal 1 damage from your base.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'SOR', number: 2 },
    ],
});
