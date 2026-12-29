// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 99e4b9e5f207437b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6421006753',
    title: 'The Mandalorian',
    subtitle: 'Weathered Pilot',
    translatedTitles: { de: 'Der Mandalorianer', es: 'El mandaloriano', fr: 'Le Mandalorien', it: 'Mandaloriano' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['bounty hunter', 'mandalorian', 'pilot'],
    keywords: ['piloting'],
    text: 'When played as a unit: Exhaust up to 2 ground units.',
    pilotText: 'Piloting [2 resources Cunning]\nWhen played as an upgrade: Exhaust an enemy unit in this arena.',
    printings: [
        { set: 'JTL', number: 210 },
    ],
});
