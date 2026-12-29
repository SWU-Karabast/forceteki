// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6c3275ecc0a7d9a2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0400955141',
    title: 'Chairman Papanoida',
    subtitle: 'Undaunted Diplomat',
    translatedTitles: { de: 'Vorsitzender Papanoida', es: 'Presidente Papanoida', fr: 'Président Papanoida', it: 'Presidente Papanoida' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 2,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['official', 'republic'],
    keywords: [],
    text: 'When a player draws 1 or more cards during the action phase: You may disclose Aggression Aggression (reveal cards from your hand with these aspect icons among them). If you do, create a Spy token.',
    printings: [
        { set: 'SEC', number: 159 },
    ],
});
