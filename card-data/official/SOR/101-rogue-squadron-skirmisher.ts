// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ae07484bcebd9b35
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3377409249',
    title: 'Rogue Squadron Skirmisher',
    type: 'unit',
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['rebel', 'speeder', 'vehicle'],
    keywords: ['ambush'],
    text: 'Ambush (After you play this unit, it may ready and attack an enemy unit.)\n\nWhen Played: Return a unit that costs 2 or less from your discard pile to your hand.',
    printings: [
        { set: 'SOR', number: 101 },
    ],
});
