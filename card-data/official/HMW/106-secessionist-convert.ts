// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0b046a8921453834
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7426739034',
    title: 'Secessionist Convert',
    translatedTitles: { de: 'Bekehrter Sezessionist', es: 'Secesionista converso', fr: 'Sécessionniste Converti', it: 'Secessionista Convertito' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['official', 'separatist'],
    keywords: ['raid', 'restore'],
    text: 'Raid 1 (This unit gets +1/+0 while attacking.)\nRestore 1 (When this unit attacks, heal 1 damage from your base.)',
    printings: [
        { set: 'HMW', number: 106 },
    ],
});
