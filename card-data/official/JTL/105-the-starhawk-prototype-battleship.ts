// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d573d8593ad03e53
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0728753133',
    title: 'The Starhawk',
    subtitle: 'Prototype Battleship',
    translatedTitles: { de: 'Starhawk', es: 'Halcón Estelar', fr: 'Le Starhawk', it: 'Starhawk' },
    type: 'unit',
    unique: true,
    cost: 9,
    power: 6,
    hp: 9,
    arena: 'space',
    aspects: ['command', 'heroism'],
    traits: ['capital ship', 'new republic', 'vehicle'],
    keywords: ['ambush'],
    text: 'Ambush\nWhile paying costs, you pay half as many resources, rounded up.',
    printings: [
        { set: 'JTL', number: 105 },
    ],
});
