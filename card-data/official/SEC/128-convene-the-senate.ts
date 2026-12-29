// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0457c0e574010333
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5001969384',
    title: 'Convene the Senate',
    translatedTitles: { de: 'Einberufung des Senats', es: 'Convocar al Senado', fr: 'Convoquer le Sénat', it: 'Convocare il Senato' },
    type: 'event',
    cost: 3,
    aspects: ['command'],
    traits: ['law'],
    keywords: [],
    text: 'Search the top 8 cards of your deck for up to 2 Official units, reveal them, and draw them. (Put the other cards on the bottom of your deck in a random order.)\nCreate a Spy token.',
    printings: [
        { set: 'SEC', number: 128 },
    ],
});
