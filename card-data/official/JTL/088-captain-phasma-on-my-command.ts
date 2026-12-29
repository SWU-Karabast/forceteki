// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 63dcd346d0ea6944
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3427170256',
    title: 'Captain Phasma',
    subtitle: 'On My Command',
    translatedTitles: { es: 'Capitana Phasma', fr: 'Capitaine Phasma', it: 'Capitano Phasma' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['first order', 'trooper'],
    keywords: [],
    text: 'When Played/On Attack: You may give another First Order unit +2/+2 for this phase.',
    printings: [
        { set: 'JTL', number: 88 },
        { set: 'IC27', number: 64 },
    ],
});
