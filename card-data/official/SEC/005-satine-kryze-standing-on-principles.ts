// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: eed3b815d42589bf
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2070613552',
    title: 'Satine Kryze',
    subtitle: 'Standing on Principles',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 0,
    hp: 8,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['mandalorian', 'official'],
    keywords: ['restore'],
    text: 'Action [Exhaust]: Heal up to 2 damage from a unit. If you do, deal that much damage to your base.',
    deployBox: 'Restore 4',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'SEC', number: 5 },
    ],
});
