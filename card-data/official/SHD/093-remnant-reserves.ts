// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: da52cfd89152e5b6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1565760222',
    title: 'Remnant Reserves',
    translatedTitles: { de: 'Reserven der Reste des Imperiums', es: 'Reservistas del Remanente', fr: 'Réserves Restantes', it: 'Scampoli di Riserve' },
    type: 'event',
    cost: 4,
    aspects: ['command', 'villainy'],
    traits: ['supply'],
    keywords: [],
    text: 'Search the top 5 cards of your deck for up to 3 units, reveal them, and draw them. (Put the other cards on the bottom of your deck in a random order.)',
    printings: [
        { set: 'SHD', number: 93 },
    ],
});
