// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 762982376adae29e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3695328235',
    title: 'Giant Gorax',
    translatedTitles: { de: 'Riesen-Gorax', es: 'Górax gigante', fr: 'Gorax Géant', it: 'Gorax Gigante' },
    type: 'unit',
    cost: 7,
    power: 7,
    hp: 7,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['creature'],
    keywords: ['overwhelm'],
    text: 'Overwhelm\nOn Attack/When Defeated: If you control an Endor base, each opponent chooses one:\nYou deal 3 damage to a unit or base they control.\nThey discard a card from their hand and defeat a resource they control.',
    printings: [
        { set: 'HMW', number: 188 },
    ],
});
