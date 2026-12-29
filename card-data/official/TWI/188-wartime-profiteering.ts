// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b18a38467583c580
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3459567689',
    title: 'Wartime Profiteering',
    translatedTitles: { de: 'Vom Krieg profitieren', es: 'Oportunismo en tiempos de guerra', fr: 'Spéculation en Temps de Guerre', it: 'Speculazione Bellica' },
    type: 'event',
    cost: 1,
    aspects: ['cunning', 'villainy'],
    traits: ['supply'],
    keywords: [],
    text: 'Look at cards from the top of your deck equal to the number of units that were defeated this phase. Draw 1 and put the others on the bottom of your deck in a random order.',
    printings: [
        { set: 'TWI', number: 188 },
    ],
});
