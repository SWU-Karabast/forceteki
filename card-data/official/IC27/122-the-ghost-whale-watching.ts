// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f38fd7e0912b8c6b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6105987112',
    title: 'The Ghost',
    subtitle: 'Whale Watching',
    type: 'unit',
    unique: true,
    cost: 7,
    power: 7,
    hp: 7,
    arena: 'space',
    aspects: ['aggression', 'heroism'],
    traits: ['rebel', 'spectre', 'transport', 'vehicle'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nWhen a friendly unit deals damage to an enemy base: If you have 7 or fewer cards in your hand, draw a card.',
    printings: [
        { set: 'IC27', number: 122 },
    ],
});
