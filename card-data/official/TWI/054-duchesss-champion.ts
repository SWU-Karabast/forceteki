// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3c52f090f478145f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7289764651',
    title: 'Duchess\'s Champion',
    translatedTitles: { de: 'Streiter der Herzogin', es: 'Adalid de la duquesa', fr: 'Champion de la Duchesse', it: 'Campione della Duchessa' },
    type: 'unit',
    cost: 4,
    power: 1,
    hp: 8,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['mandalorian'],
    keywords: ['sentinel'],
    text: 'While an opponent controls 3 or more units, this unit gains Sentinel. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'TWI', number: 54 },
    ],
});
