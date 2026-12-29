// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 070df80654bb32c1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6675670985',
    title: 'The Mandalorian',
    subtitle: 'From the Shadows',
    translatedTitles: { de: 'Der Mandalorianer', es: 'El mandaloriano', fr: 'Le Mandalorien', it: 'Mandaloriano' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 5,
    hp: 3,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['bounty hunter', 'mandalorian'],
    keywords: ['shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to him.)\nOn Attack: If the defending unit is exhausted, it gets –4/–0 for this attack.',
    printings: [
        { set: 'IC27', number: 157 },
    ],
});
