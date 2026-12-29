// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 811449c1cb949b5d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8055390529',
    title: 'Traitorous',
    translatedTitles: { de: 'Verräterisch', es: 'Perfidia', fr: 'Traître', it: 'Traditore' },
    type: 'upgrade',
    cost: 5,
    power: 0,
    hp: 0,
    aspects: ['command'],
    traits: ['innate'],
    keywords: [],
    text: 'When this upgrade attaches to a non-leader unit that costs 3 or less: Take control of that unit.\nWhen this upgrade detaches from a unit: That unit\'s owner takes control of it.',
    printings: [
        { set: 'SOR', number: 122 },
    ],
});
