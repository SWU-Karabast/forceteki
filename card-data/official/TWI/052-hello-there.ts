// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e3330132755e8130
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4036958275',
    title: 'Hello There',
    translatedTitles: { de: 'Hallo, wie geht\'s denn so?', es: '¿Qué tal?', fr: 'Bien Le Bonjour', it: 'Salve a Tutti' },
    type: 'event',
    cost: 3,
    aspects: ['heroism', 'vigilance'],
    traits: ['trick'],
    keywords: [],
    text: 'Choose a unit that entered play this phase. It gets –4/–4 for this phase.',
    printings: [
        { set: 'TWI', number: 52 },
        { set: 'IC27', number: 44 },
    ],
});
