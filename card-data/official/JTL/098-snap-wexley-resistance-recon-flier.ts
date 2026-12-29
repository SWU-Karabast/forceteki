// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 99166b85bc520f5c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0524529055',
    title: 'Snap Wexley',
    subtitle: 'Resistance Recon Flier',
    type: 'unit',
    unique: true,
    cost: 3,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['pilot', 'resistance'],
    keywords: ['piloting'],
    text: 'When played as a unit/On Attack: The next Resistance card you play this phase costs 1 resource less.',
    pilotText: 'Piloting [2 resources Command Heroism]\nWhen played as an upgrade: Search the top 5 cards of your deck for a Resistance card, reveal it, and draw it.',
    printings: [
        { set: 'JTL', number: 98 },
    ],
});
