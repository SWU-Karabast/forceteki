// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: deb4ad6574bfd6ae
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6087834273',
    title: 'Restock',
    translatedTitles: { de: 'Vorräte auffüllen', es: 'Aprovisionamiento', fr: 'Ravitaillement', it: 'Riassortimento' },
    type: 'event',
    cost: 1,
    aspects: [],
    traits: ['supply'],
    keywords: [],
    text: 'Choose up to 4 cards in a discard pile. Put them on the bottom of their owner\'s deck in a random order.',
    printings: [
        { set: 'SOR', number: 252 },
    ],
});
