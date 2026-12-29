// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 808bd21ad23641d0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9146061927',
    title: 'Jango Fett',
    subtitle: 'Guarding the Count',
    type: 'unit',
    unique: true,
    cost: 5,
    power: 5,
    hp: 5,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['bounty hunter', 'separatist'],
    keywords: ['ambush'],
    text: 'While an enemy unit has attacked your base this phase, this unit gains Ambush. (When you play this unit, he may attack an enemy unit.)\nOn Attack: Give an enemy unit –3/–0 for this phase.',
    printings: [
        { set: 'TS26', number: 75 },
    ],
});
