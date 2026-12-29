// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: dabb0b9fec3bfe4c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3468546373',
    title: 'General Rieekan',
    subtitle: 'Defensive Strategist',
    translatedTitles: { fr: 'Général Rieekan', it: 'Generale Rieekan' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 5,
    hp: 7,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['official', 'rebel'],
    keywords: ['sentinel'],
    text: 'When Played/On Attack: Choose a friendly unit. If it has Sentinel, give an Experience token to it. Otherwise, it gains Sentinel for this phase.',
    printings: [
        { set: 'SHD', number: 103 },
    ],
});
