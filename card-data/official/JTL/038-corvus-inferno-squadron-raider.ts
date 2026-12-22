// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1d7f06a39d407ce2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0753794638',
    title: 'Corvus',
    subtitle: 'Inferno Squadron Raider',
    type: 'unit',
    unique: true,
    cost: 5,
    power: 4,
    hp: 5,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: ['restore'],
    text: 'Restore 2\nWhen Played: You may attach a friendly Pilot unit or upgrade to this unit. (Defeat all upgrades on that Pilot and remove all damage from it.)',
    printings: [
        { set: 'JTL', number: 38 },
    ],
});
