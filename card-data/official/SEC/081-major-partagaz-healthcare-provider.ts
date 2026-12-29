// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4ad406e7d593d0b1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2183727633',
    title: 'Major Partagaz',
    subtitle: 'Healthcare Provider',
    translatedTitles: { es: 'Mayor Partagaz', it: 'Maggiore Partagaz' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 0,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: ['overwhelm'],
    text: 'Overwhelm\nWhen another friendly Official unit attacks: This unit gets +2/+2 for this phase.',
    printings: [
        { set: 'SEC', number: 81 },
    ],
});
