// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5e36b1b35f9d94e9
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0897893150',
    title: 'Cunning Ploy',
    translatedTitles: { de: 'Raffiniertes Manöver', es: 'Ardid astuto', fr: 'Stratagème rusé', it: 'Giocare d\'Astuzia' },
    type: 'event',
    cost: 4,
    aspects: ['cunning'],
    traits: ['trick'],
    keywords: [],
    text: 'Look at an opponent\'s hand. You may discard a card from it. If you do, that player draws a card.\nExhaust an enemy unit.\nYou may attack with a unit. It gets +3/+0 for this attack.',
    printings: [
        { set: 'IC27', number: 168 },
    ],
});
