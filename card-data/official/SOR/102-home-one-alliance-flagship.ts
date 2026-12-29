// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: dc9e04c0c524e5ae
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4919000710',
    title: 'Home One',
    subtitle: 'Alliance Flagship',
    translatedTitles: { es: 'Hogar Uno' },
    type: 'unit',
    unique: true,
    cost: 8,
    power: 7,
    hp: 7,
    arena: 'space',
    aspects: ['command', 'heroism'],
    traits: ['capital ship', 'rebel', 'vehicle'],
    keywords: ['restore'],
    text: 'Restore 2\nEach other friendly unit gains Restore 1.\nWhen Played: Play a Heroism unit from your discard pile. It costs 3 resources less.',
    printings: [
        { set: 'SOR', number: 102 },
    ],
});
