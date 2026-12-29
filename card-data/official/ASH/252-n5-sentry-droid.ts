// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1d94664e241bb92d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1501081173',
    title: 'N5 Sentry Droid',
    translatedTitles: { de: 'N5-Wachdroide', es: 'Droide centinela N5', fr: 'Droïde Sentinelle N5', it: 'Droide Sentinella N5' },
    type: 'unit',
    cost: 3,
    power: 4,
    hp: 2,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['droid', 'new republic'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'ASH', number: 252 },
    ],
});
