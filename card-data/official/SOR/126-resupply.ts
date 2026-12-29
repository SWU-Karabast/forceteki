// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3cd0832b67772ded
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2703877689',
    title: 'Resupply',
    translatedTitles: { de: 'Neue Lieferung', es: 'Reabastecimiento', fr: 'Réapprovisionnement', it: 'Rifornimento' },
    type: 'event',
    cost: 3,
    aspects: ['command'],
    traits: ['supply'],
    keywords: [],
    text: 'Resource this event.',
    printings: [
        { set: 'SOR', number: 126 },
        { set: 'TWI', number: 127 },
    ],
});
