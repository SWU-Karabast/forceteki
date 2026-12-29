// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 248af99d88f3717c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3423899169',
    title: 'Toydarian Technician',
    translatedTitles: { de: 'Toydarianischer Techniker', es: 'Técnico toydariano', fr: 'Technicien Toydarien', it: 'Tecnico Toydariano' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['cunning', 'vigilance'],
    traits: ['underworld'],
    keywords: ['raid', 'restore'],
    text: 'Raid 1 (This unit gets +1/+0 while attacking.)\nRestore 1 (When this unit attacks, heal 1 damage from your base.)',
    printings: [
        { set: 'LAW', number: 90 },
    ],
});
