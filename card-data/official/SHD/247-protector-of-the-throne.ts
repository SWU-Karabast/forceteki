// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6406ba2ea3d3f819
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9405733493',
    title: 'Protector of the Throne',
    translatedTitles: { de: 'Beschützer des Throns', es: 'Protector del trono', fr: 'Protecteur du Trône', it: 'Protettore del Trono' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['mandalorian'],
    keywords: ['sentinel'],
    text: 'While this unit is upgraded, it gains Sentinel. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SHD', number: 247 },
    ],
});
