// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 50fa3ba6e26b0078
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7728042035',
    title: 'Chimaera',
    subtitle: 'Flagship of the Seventh Fleet',
    type: 'unit',
    unique: true,
    cost: 8,
    power: 8,
    hp: 7,
    arena: 'space',
    aspects: ['cunning', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: ['shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to it.)\n\nOn Attack: Name a card. An opponent reveals their hand and discards a card with that name from it.',
    printings: [
        { set: 'SOR', number: 185 },
    ],
});
