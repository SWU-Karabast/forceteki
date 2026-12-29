// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 665cb55bbe966630
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7728042035',
    title: 'Chimaera',
    subtitle: 'Flagship of the Seventh Fleet',
    translatedTitles: { es: 'Quimera' },
    type: 'unit',
    unique: true,
    cost: 8,
    power: 8,
    hp: 7,
    arena: 'space',
    aspects: ['cunning', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: ['shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to it.)\nOn Attack: Name a card. An opponent reveals their hand and discards a card with that name from it.',
    printings: [
        { set: 'SOR', number: 185 },
    ],
});
