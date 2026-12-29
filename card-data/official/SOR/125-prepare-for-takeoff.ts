// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4b0d48c09de6e6f5
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3974134277',
    title: 'Prepare for Takeoff',
    translatedTitles: { de: 'Startvorbereitungen', es: 'Preparativos para el despegue', fr: 'Préparation au Décollage', it: 'Prepararsi al Decollo' },
    type: 'event',
    cost: 2,
    aspects: ['command'],
    traits: ['plan'],
    keywords: [],
    text: 'Search the top 8 cards of your deck for up to 2 Vehicle units, reveal them, and draw them. (Put the other cards on the bottom of your deck in a random order.)',
    printings: [
        { set: 'SOR', number: 125 },
        { set: 'JTL', number: 128 },
    ],
});
