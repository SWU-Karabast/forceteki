// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d7d26982d92f3a0a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5480486728',
    title: 'Blizzard One',
    subtitle: 'Veers at the Helm',
    translatedTitles: { de: 'Blizzard Eins', es: 'Ventisca Uno', it: 'Blizzard Uno' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 5,
    hp: 7,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'vehicle', 'walker'],
    keywords: [],
    text: 'When Played: You may defeat a non-leader ground unit with 3 or less remaining HP.',
    printings: [
        { set: 'IBH', number: 99 },
        { set: 'IC27', number: 25 },
    ],
});
