// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 06ffb82732f0a3c0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2432897157',
    title: 'Qi\'ra',
    subtitle: 'I Alone Survived',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 0,
    hp: 8,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['underworld'],
    keywords: ['grit'],
    text: 'Action [1 resource, Exhaust]: Deal 2 damage to a friendly unit. Then, give a Shield token to it.',
    deployBox: 'Grit (This unit gets +1/+0 for each damage on her.)\nWhen Deployed: Heal all damage from each unit. Then, deal damage to each unit equal to half its remaining HP, rounded down.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'SHD', number: 2 },
    ],
});
