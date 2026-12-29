// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 55d360ab0ddc1977
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8875606707',
    title: 'Display Piece',
    translatedTitles: { de: 'Ausstellungsstück', es: 'Pieza de exposición', fr: 'Œuvre Exposée', it: 'Pezzo da Esposizione' },
    type: 'event',
    cost: 4,
    aspects: ['vigilance', 'villainy'],
    traits: ['supply'],
    keywords: [],
    text: 'Defeat an enemy non-leader unit. Its controller resources it from its owner\'s discard pile.',
    printings: [
        { set: 'LAW', number: 103 },
    ],
});
