// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9feef46a9df91efa
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0571552412',
    title: 'Coleman Trebor',
    subtitle: 'Jedi Rescuer',
    type: 'unit',
    unique: true,
    cost: 1,
    power: 2,
    hp: 2,
    arena: 'ground',
    aspects: ['aggression', 'heroism', 'vigilance'],
    traits: ['force', 'jedi', 'republic'],
    keywords: ['hidden'],
    text: 'Hidden (This unit can\'t be attacked if he was played this phase.)\nWhen Played: Deal 1 damage to each enemy base. Heal 1 damage from your base for each damage dealt this way.',
    printings: [
        { set: 'TS26', number: 19 },
    ],
});
