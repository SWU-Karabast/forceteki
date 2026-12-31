// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7dc9b6f88272bc36
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2503039837',
    title: 'Moff Gideon',
    subtitle: 'Formidable Commander',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: ['overwhelm'],
    text: 'Action [Exhaust]: Attack with a unit that costs 3 or less. If it\'s attacking a unit, it gets +1/+0 for this attack.',
    deployBox: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nEach friendly unit that costs 3 or less gets +1/+0 and gains Overwhelm while attacking an enemy unit.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader. (Flip him, ready him, and move him to the ground arena.)',
    printings: [
        { set: 'SHD', number: 7 },
    ],
});
