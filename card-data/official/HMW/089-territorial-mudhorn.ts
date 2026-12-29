// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: efe303f8375056ba
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7799449944',
    title: 'Territorial Mudhorn',
    translatedTitles: { de: 'Revierkämpfendes Schlammhorn', es: 'Cuerno de barro territorial', fr: 'Mudhorn Territorial', it: 'Mudhorn Territoriale' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 5,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['creature'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'HMW', number: 89 },
    ],
});
