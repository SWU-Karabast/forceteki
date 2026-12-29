// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 75ca55a656f6cd61
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3381931079',
    title: 'Malevolence',
    subtitle: 'Grievous\'s Secret Weapon',
    translatedTitles: { fr: 'Le Malveillant' },
    type: 'unit',
    unique: true,
    cost: 9,
    power: 7,
    hp: 7,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['capital ship', 'separatist', 'vehicle'],
    keywords: ['exploit', 'restore'],
    text: 'Exploit 4\nRestore 2\nWhen Played: Give an enemy unit –4/–0 for this phase. It can\'t attack for this phase.',
    printings: [
        { set: 'TWI', number: 39 },
    ],
});
