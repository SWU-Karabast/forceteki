// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 95d344590c9a63bd
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1858275309',
    title: 'Admiral Ozzel',
    subtitle: 'As Clumsy as He Is Stupid',
    translatedTitles: { es: 'Almirante Ozzel', fr: 'Amiral Ozzel', it: 'Ammiraglio Ozzel' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 1,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: [],
    text: 'When Defeated: Each opponent discards a card from their hand.',
    printings: [
        { set: 'IBH', number: 85 },
    ],
});
