// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 801d438985d0a6ce
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0033766648',
    title: 'Shatterpoint',
    translatedTitles: { de: 'Bruchpunkt', es: 'Punto de fractura', fr: 'Point de Bascule', it: 'Punto di Rottura' },
    type: 'event',
    cost: 4,
    aspects: ['vigilance'],
    traits: ['force'],
    keywords: [],
    text: 'Choose one:\nDefeat a non-leader unit with 3 or less remaining HP.\nUse the Force (lose your Force token). If you do, defeat a non-leader unit.',
    printings: [
        { set: 'LOF', number: 79 },
    ],
});
