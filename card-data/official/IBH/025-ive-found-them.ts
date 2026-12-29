// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c28774d3e0e850d8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0434810928',
    title: 'I\'ve Found Them',
    translatedTitles: { de: 'Ich hab sie gefunden', es: 'Les he encontrado', fr: 'Je les Ai Trouvés', it: 'Li Ho Trovati' },
    type: 'event',
    cost: 2,
    aspects: ['command'],
    traits: ['gambit'],
    keywords: [],
    text: 'Reveal the top 3 cards of your deck. Draw a unit revealed this way, then discard the other revealed cards.',
    printings: [
        { set: 'IBH', number: 25 },
    ],
});
