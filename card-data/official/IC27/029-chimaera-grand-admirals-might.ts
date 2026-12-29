// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3ca673b850d551e9
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0013137056',
    title: 'Chimaera',
    subtitle: 'Grand Admiral\'s Might',
    translatedTitles: { es: 'Quimera' },
    type: 'unit',
    unique: true,
    cost: 10,
    power: 8,
    hp: 8,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: ['shielded'],
    text: 'Shielded\nWhen Played: Give an Experience token to each friendly unit for each upgrade on it. Then, heal 1 damage from your base for each friendly upgrade.',
    printings: [
        { set: 'IC27', number: 29 },
    ],
});
