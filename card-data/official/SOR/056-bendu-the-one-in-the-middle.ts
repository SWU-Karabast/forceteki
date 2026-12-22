// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d9b23f18b573827b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5707383130',
    title: 'Bendu',
    subtitle: 'The One in the Middle',
    type: 'unit',
    unique: true,
    cost: 6,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['vigilance', 'vigilance'],
    traits: ['creature', 'force'],
    keywords: ['sentinel'],
    text: 'Sentinel (Units in this arena can\'t attack your non-Sentinel units or your base.)\n\nOn Attack: The next non-[Heroism], non-[Villainy] card you play this phase costs [2 resources] less.',
    printings: [
        { set: 'SOR', number: 56 },
    ],
});
