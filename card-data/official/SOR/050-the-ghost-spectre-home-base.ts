// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0acd1afd002bac75
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6931439330',
    title: 'The Ghost',
    subtitle: 'Spectre Home Base',
    type: 'unit',
    unique: true,
    cost: 6,
    power: 5,
    hp: 5,
    arena: 'space',
    aspects: ['heroism', 'vigilance'],
    traits: ['rebel', 'spectre', 'transport', 'vehicle'],
    keywords: ['shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to it.)\n\nWhen Played/On Attack: You may give a Shield token to another SPECTRE unit.',
    printings: [
        { set: 'SOR', number: 50 },
    ],
});
