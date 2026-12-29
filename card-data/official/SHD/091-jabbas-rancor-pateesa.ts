// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5e2d7cb03bde8c30
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8380936981',
    title: 'Jabba\'s Rancor',
    subtitle: 'Pateesa',
    translatedTitles: { de: 'Jabbas Rancor', es: 'Rancor de Jabba', fr: 'Rancor de Jabba', it: 'Rancor di Jabba' },
    type: 'unit',
    unique: true,
    cost: 8,
    power: 9,
    hp: 9,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['creature', 'underworld'],
    keywords: [],
    text: 'If you control Jabba the Hutt (as a leader or unit), this unit costs 1 resource less to play.\nWhen Played/On Attack: Deal 3 damage to another friendly ground unit and 3 damage to an enemy ground unit.',
    printings: [
        { set: 'SHD', number: 91 },
    ],
});
