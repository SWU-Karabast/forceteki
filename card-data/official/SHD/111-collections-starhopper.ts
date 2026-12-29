// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0affbe06f36282d0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5171970586',
    title: 'Collections Starhopper',
    translatedTitles: { de: 'Inkasso-Starhopper', es: 'Saltador Estelar recaudador', fr: 'Starhopper de Collection', it: 'Starhopper Riscossore' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 2,
    arena: 'space',
    aspects: ['command'],
    traits: ['fighter', 'underworld', 'vehicle'],
    keywords: ['smuggle'],
    text: 'Smuggle [3 resources Command] (If this card is a resource, you may play it for its smuggle cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SHD', number: 111 },
    ],
});
