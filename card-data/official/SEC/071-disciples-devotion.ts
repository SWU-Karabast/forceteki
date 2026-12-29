// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ed650584f85c0ddf
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0217687208',
    title: 'Disciples\' Devotion',
    translatedTitles: { de: 'Hingabe des Jüngers', es: 'Devoción de los discípulos', fr: 'Dévotion des Disciples', it: 'Devozione del Discepolo' },
    type: 'upgrade',
    cost: 3,
    power: 0,
    hp: 0,
    aspects: ['vigilance'],
    traits: ['innate'],
    keywords: ['sentinel'],
    text: 'While attached unit is exhausted, it gains Sentinel. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SEC', number: 71 },
        { set: 'IC27', number: 53 },
    ],
});
