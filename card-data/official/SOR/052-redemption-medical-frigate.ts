// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f8e06a5638c7260f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3896582249',
    title: 'Redemption',
    subtitle: 'Medical Frigate',
    type: 'unit',
    unique: true,
    cost: 8,
    power: 6,
    hp: 9,
    arena: 'space',
    aspects: ['heroism', 'vigilance'],
    traits: ['capital ship', 'rebel', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nWhen Played: Heal up to 8 total damage from any number of units and/or bases. Deal that much damage to this unit.',
    printings: [
        { set: 'SOR', number: 52 },
    ],
});
