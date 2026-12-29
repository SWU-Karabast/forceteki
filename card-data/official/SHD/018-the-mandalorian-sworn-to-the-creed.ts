// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a71553c2c84e75a8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9005139831',
    title: 'The Mandalorian',
    subtitle: 'Sworn To The Creed',
    translatedTitles: { de: 'Der Mandalorianer', es: 'El mandaloriano', fr: 'Le Mandalorien', it: 'Mandaloriano' },
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['bounty hunter', 'mandalorian'],
    keywords: [],
    text: 'When you play an upgrade: You may exhaust this leader. If you do, exhaust an enemy unit with 4 or less remaining HP.',
    deployBox: 'When you play an upgrade: You may exhaust an enemy unit with 6 or less remaining HP.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader. (Flip him, ready him, and move him to the ground arena.)',
    printings: [
        { set: 'SHD', number: 18 },
    ],
});
