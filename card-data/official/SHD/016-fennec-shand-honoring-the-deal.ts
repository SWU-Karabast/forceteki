// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 323e572f9120da6c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0911874487',
    title: 'Fennec Shand',
    subtitle: 'Honoring the Deal',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['underworld'],
    keywords: ['ambush', 'saboteur'],
    text: 'Action [1 resource, Exhaust]: Play a unit that costs 4 or less from your hand (paying its cost). Give it Ambush for this phase. (When you play this unit, it may attack an enemy unit.)',
    deployBox: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)\nAction: Play a unit that costs 4 or less from your hand (paying its cost). Give it Ambush for this phase.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'SHD', number: 16 },
    ],
});
