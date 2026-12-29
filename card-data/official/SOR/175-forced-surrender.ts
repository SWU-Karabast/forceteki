// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ad1d1dedf84bb6aa
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5871074103',
    title: 'Forced Surrender',
    translatedTitles: { de: 'Erzwungene Kapitulation', es: 'Rendición forzosa', fr: 'Capitulation Forcée', it: 'Resa Forzata' },
    type: 'event',
    cost: 6,
    aspects: ['aggression'],
    traits: ['plan'],
    keywords: [],
    text: 'Draw 2 cards. Each opponent whose base you\'ve damaged this phase discards 2 cards from their hand.',
    printings: [
        { set: 'SOR', number: 175 },
    ],
});
