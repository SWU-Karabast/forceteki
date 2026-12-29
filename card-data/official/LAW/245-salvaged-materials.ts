// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: cdf42cabf10b1356
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6733770226',
    title: 'Salvaged Materials',
    translatedTitles: { de: 'Wiederverwertbare Teile', es: 'Materiales recuperados', fr: 'Matériels Récupérés', it: 'Materiali di Recupero' },
    type: 'event',
    cost: 1,
    aspects: ['cunning'],
    traits: ['supply'],
    keywords: [],
    text: 'Play an Item upgrade from your discard pile. It costs 3 resources less. At the start of the next regroup phase, defeat it.',
    printings: [
        { set: 'LAW', number: 245 },
    ],
});
