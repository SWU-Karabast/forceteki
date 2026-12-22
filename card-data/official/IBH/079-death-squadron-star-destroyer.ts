// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4f1184b21469c61d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0162722840',
    title: 'Death Squadron Star Destroyer',
    type: 'unit',
    cost: 7,
    power: 5,
    hp: 6,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'IBH', number: 79 },
        { set: 'IBH', number: 98 },
    ],
});
