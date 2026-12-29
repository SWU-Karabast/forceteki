// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 144551bf5e62308d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8221105498',
    title: 'Stockpile',
    translatedTitles: { de: 'Vorratslager', es: 'Almacén de reservas', fr: 'Accumulation', it: 'Cumulo di Scorte' },
    type: 'event',
    cost: 6,
    aspects: ['command'],
    traits: ['supply'],
    keywords: [],
    text: 'Resource this event and the top card of your deck.',
    printings: [
        { set: 'LAW', number: 171 },
    ],
});
