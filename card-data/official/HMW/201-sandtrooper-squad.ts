// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fdb4bea0922f795d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5756928198',
    title: 'Sandtrooper Squad',
    translatedTitles: { de: 'Sandtruppler-Einheit', es: 'Escuadra de soldados de las arenas', fr: 'Escouade de Sandtroopers', it: 'Squadra di Soldati del Deserto' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['imperial', 'trooper'],
    keywords: ['ambush', 'raid'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nRaid 1 (This unit gets +1/+0 while attacking.)',
    printings: [
        { set: 'HMW', number: 201 },
    ],
});
