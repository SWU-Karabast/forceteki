// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 42b7547553dbb482
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4828998087',
    title: 'Ravager',
    subtitle: 'Final Imperial Command',
    translatedTitles: { es: 'Desolador' },
    type: 'unit',
    unique: true,
    cost: 9,
    power: 8,
    hp: 10,
    arena: 'space',
    aspects: ['command', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: ['restore'],
    text: 'Restore 2\nWhen you play a unit: You may have it deal damage equal to its power to a unit in the same arena.',
    printings: [
        { set: 'ASH', number: 102 },
    ],
});
