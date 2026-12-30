// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4a515e083c89489b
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
    aspects: ['vigilance'],
    traits: ['creature', 'force'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nOn Attack: The next non-Heroism, non-Villainy card you play this phase costs 2 resources less.',
    printings: [
        { set: 'SOR', number: 56 },
    ],
});
