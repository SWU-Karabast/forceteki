// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1a90d1f3e80f79a8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1090660242',
    title: 'The Client',
    subtitle: 'Dictated by Discretion',
    type: 'unit',
    unique: true,
    cost: 3,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: ['bounty', 'shielded'],
    text: 'Shielded\nAction [Exhaust]: Choose a unit. For this phase, it gains: “Bounty — Heal 5 damage from a base.” (When that unit is defeated or captured, its opponent collects its bounty.)',
    printings: [
        { set: 'SHD', number: 31 },
    ],
});
