// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d6e92380041eba3d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2870878795',
    title: 'Padmé Amidala',
    subtitle: 'Serving the Republic',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 2,
    hp: 7,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['naboo', 'official', 'republic'],
    keywords: ['coordinate', 'restore'],
    text: 'Coordinate — Action [1 resource, Exhaust]: Search the top 3 cards of your deck for a Republic card, reveal it, and draw it. (Put the other cards on the bottom of your deck in a random order. Gain this ability while you control 3 or more units.)',
    deployBox: 'Restore 1 (When this unit attacks, heal 1 damage from your base.)\nCoordinate — On Attack: Search the top 3 cards of your deck for a Republic card, reveal it, and draw it.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'TWI', number: 8 },
    ],
});
