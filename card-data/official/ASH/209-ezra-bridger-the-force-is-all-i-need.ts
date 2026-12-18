// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 179c415501eb9288
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8765396756',
    title: 'Ezra Bridger',
    subtitle: 'The Force is All I Need',
    type: 'unit',
    unique: true,
    cost: 6,
    power: 6,
    hp: 6,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['force', 'jedi', 'spectre'],
    keywords: ['support'],
    text: 'Support (When you play this unit, you may attack with another unit. It gains this unit\'s other abilities for this attack.)\nOn Attack: If this unit is upgraded, you may give a unit –3/–0 for this phase.',
    printings: [
        { set: 'ASH', number: 209 },
    ],
});
