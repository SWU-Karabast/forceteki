// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3780f3aac03ef965
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2424880043',
    title: 'Boba Fett\'s Rancor',
    subtitle: 'Emotionally Complex Creature',
    translatedTitles: { de: 'Boba Fetts Rancor', es: 'Rancor de Boba Fett', fr: 'Rancor de Boba Fett', it: 'Rancor di Boba Fett' },
    type: 'unit',
    unique: true,
    cost: 8,
    power: 8,
    hp: 9,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['creature', 'underworld'],
    keywords: [],
    text: 'When Played: Deal 5 damage to your base. Then, deal 5 damage to an enemy ground unit. Then, deal 5 damage to the same unit.\nOn Attack: You may deal 1 damage to a base for every 5 damage on your base.',
    printings: [
        { set: 'ASH', number: 179 },
    ],
});
