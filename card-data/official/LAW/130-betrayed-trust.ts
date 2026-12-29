// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 64046f89f11831be
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7069221067',
    title: 'Betrayed Trust',
    translatedTitles: { de: 'Vertrauen missbrauchen', es: 'Confianza traicionada', fr: 'Confiance Trahie', it: 'Fiducia Tradita' },
    type: 'event',
    cost: 2,
    aspects: ['vigilance'],
    traits: ['trick'],
    keywords: [],
    text: 'Choose an enemy unit. For this phase, that unit can\'t deal combat damage.',
    printings: [
        { set: 'LAW', number: 130 },
        { set: 'IC27', number: 55 },
    ],
});
