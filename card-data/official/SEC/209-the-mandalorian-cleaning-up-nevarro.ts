// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c740941730e3b385
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7522568119',
    title: 'The Mandalorian',
    subtitle: 'Cleaning Up Nevarro',
    translatedTitles: { de: 'Der Mandalorianer', es: 'El mandaloriano', fr: 'Le Mandalorien', it: 'Mandaloriano' },
    type: 'unit',
    unique: true,
    cost: 8,
    power: 6,
    hp: 8,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['bounty hunter', 'mandalorian'],
    keywords: ['ambush'],
    text: 'Ambush\nWhen Attack Ends: If the defending unit was defeated, you may choose an enemy non-leader unit. This unit captures it.',
    printings: [
        { set: 'SEC', number: 209 },
    ],
});
