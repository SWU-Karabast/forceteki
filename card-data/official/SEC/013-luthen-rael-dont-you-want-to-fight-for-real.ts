// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 64a1269da18efb19
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8780923793',
    title: 'Luthen Rael',
    subtitle: 'Don\'t You Want to Fight For Real?',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 2,
    hp: 7,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['rebel'],
    keywords: [],
    text: 'When a friendly unit is defeated: If it attacked this action, you may exhaust this leader. If you do, deal 1 damage to a unit or base.',
    deployBox: 'When a friendly unit is defeated: If it attacked this action, you may deal 2 damage to a unit or base.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'SEC', number: 13 },
    ],
});
