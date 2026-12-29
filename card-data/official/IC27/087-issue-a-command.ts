// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 22153042d890755a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3426175825',
    title: 'Issue a Command',
    translatedTitles: { de: 'Kommandos geben', es: 'Impartir una orden', fr: 'Exécuter un Ordre', it: 'Autorità di Comando' },
    type: 'event',
    cost: 4,
    aspects: ['command'],
    traits: ['plan'],
    keywords: [],
    text: 'Reveal the top card of your deck. If it\'s a unit, draw it.\nGive an Experience token to a friendly unit.\nResource this event.',
    printings: [
        { set: 'IC27', number: 87 },
    ],
});
