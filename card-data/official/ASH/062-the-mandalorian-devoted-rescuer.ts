// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4717d41ce0d09697
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1288292674',
    title: 'The Mandalorian',
    subtitle: 'Devoted Rescuer',
    translatedTitles: { de: 'Der Mandalorianer', es: 'El mandaloriano', fr: 'Le Mandalorien', it: 'Mandaloriano' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 5,
    hp: 4,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['mandalorian'],
    keywords: ['shielded'],
    text: 'Shielded\nIf damage would be dealt to another friendly unit, you may defeat a Shield token on this unit. If you do, prevent that damage.',
    printings: [
        { set: 'ASH', number: 62 },
    ],
});
