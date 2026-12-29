// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 16367ff2b0a8ee96
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5027991609',
    title: 'Separatist Commando',
    translatedTitles: { de: 'Separatistenkommando', es: 'Comando separatista', fr: 'Commando Séparatiste', it: 'Commando Separatista' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['droid', 'separatist', 'trooper'],
    keywords: ['raid'],
    text: 'While you control another Separatist unit, this unit gains Raid 2. (It gets +2/+0 while attacking.)',
    printings: [
        { set: 'TWI', number: 180 },
        { set: 'IC27', number: 140 },
    ],
});
