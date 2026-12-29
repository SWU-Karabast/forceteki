// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 31e038563003e74e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6421006753',
    title: 'The Mandalorian',
    subtitle: 'Weathered Pilot',
    type: 'unit',
    unique: true,
    cost: 5,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['cunning', 'cunning'],
    traits: ['bounty hunter', 'mandalorian', 'pilot'],
    keywords: ['piloting'],
    text: 'When played as a unit: Exhaust up to 2 ground units.',
    pilotText: 'Piloting [2 resources Cunning]\nWhen played as an upgrade: Exhaust an enemy unit in this arena.',
    printings: [
        { set: 'JTL', number: 210 },
    ],
});
