// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6727b99f3c5af405
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9196710830',
    title: 'Jango Fett',
    subtitle: 'Wily Mercenary',
    type: 'unit',
    unique: true,
    cost: 6,
    power: 6,
    hp: 5,
    arena: 'ground',
    aspects: ['cunning', 'vigilance', 'villainy'],
    traits: ['bounty hunter', 'underworld'],
    keywords: ['shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to him.)\nOn Attack: If this unit is upgraded, exhaust an enemy unit.',
    printings: [
        { set: 'LAW', number: 87 },
    ],
});
