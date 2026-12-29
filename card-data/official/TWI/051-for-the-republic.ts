// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 374877b804401ff2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7884488904',
    title: 'For The Republic',
    translatedTitles: { de: 'Für die Republik', es: 'Por la República', fr: 'Pour la République', it: 'Per la Repubblica' },
    type: 'upgrade',
    cost: 3,
    power: 0,
    hp: 0,
    aspects: ['heroism', 'vigilance'],
    traits: ['republic'],
    keywords: ['coordinate', 'restore'],
    text: 'If you control 3 or more Republic units, this upgrade costs 2 resources less to play.\nAttached unit gains: “Coordinate — Restore 2.”',
    printings: [
        { set: 'TWI', number: 51 },
    ],
});
