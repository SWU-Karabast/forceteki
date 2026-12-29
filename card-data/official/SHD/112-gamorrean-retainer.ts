// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e8b63aa34e0b63b7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4590862665',
    title: 'Gamorrean Retainer',
    translatedTitles: { de: 'Altgedienter Gamorreaner', es: 'Siervo gamorreano', fr: 'Geôlier Gamorréen', it: 'Servitore Gamorreano' },
    type: 'unit',
    cost: 2,
    power: 3,
    hp: 2,
    arena: 'ground',
    aspects: ['command'],
    traits: ['underworld'],
    keywords: ['sentinel'],
    text: 'While you control another Command unit, this unit gains Sentinel. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SHD', number: 112 },
    ],
});
