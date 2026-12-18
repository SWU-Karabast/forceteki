// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5dce3fb3e32563f6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1480894253',
    title: 'Kylo Ren',
    subtitle: 'Rash and Deadly',
    type: 'leader',
    unique: true,
    cost: 4,
    power: 5,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['first order', 'force'],
    keywords: [],
    text: 'Action [Exhaust, discard a card from your hand]: Give a unit +2/+0 for this phase.',
    deployBox: 'This unit gets –1/–0 for each card in your hand.',
    epicAction: 'Epic Action: If you control 4 or more resources, deploy this leader.',
    printings: [
        { set: 'SHD', number: 11 },
    ],
});
