// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4a85cd4bce90237a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3750822861',
    title: 'Remove the Chip',
    translatedTitles: { de: 'Den Chip entfernen', es: 'Extraer el chip', fr: 'Retirer la Puce', it: 'Rimozione del Chip' },
    type: 'event',
    cost: 2,
    aspects: ['aggression'],
    traits: ['modification'],
    keywords: [],
    text: 'Deal 2 damage to a unit. If it\'s a Clone, ready it.',
    printings: [
        { set: 'TS26', number: 69 },
    ],
});
