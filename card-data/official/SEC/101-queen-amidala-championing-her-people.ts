// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b6defee18ec7813d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2638173987',
    title: 'Queen Amidala',
    subtitle: 'Championing Her People',
    translatedTitles: { de: 'Königin Amidala', es: 'Reina Amidala', fr: 'Reine Amidala', it: 'Regina Amidala' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 5,
    hp: 3,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['naboo', 'official'],
    keywords: [],
    text: 'When Played: Create 2 Spy tokens.\nIf damage would be dealt to this unit, you may defeat another friendly unit that shares a trait with this unit. If you do, prevent that damage.',
    printings: [
        { set: 'SEC', number: 101 },
    ],
});
