// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ff05a5b7e4e0262c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9927473096',
    title: 'Patrolling AAT',
    translatedTitles: { de: 'Patrouillierender AAT', es: 'AAT de patrulla', fr: 'CAB en Patrouille', it: 'AAT Pattugliatore' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['villainy'],
    traits: ['separatist', 'tank', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'TWI', number: 232 },
    ],
});
