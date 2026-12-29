// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 676af1747ac8bdaa
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7505293719',
    title: 'The Mandalorian',
    subtitle: 'Let\'s See the Puck',
    translatedTitles: { de: 'Der Mandalorianer', es: 'El mandaloriano', fr: 'Le Mandalorien', it: 'Mandaloriano' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 6,
    hp: 5,
    arena: 'ground',
    aspects: ['aggression', 'vigilance'],
    traits: ['bounty hunter', 'mandalorian'],
    keywords: [],
    text: 'When Played: Draw a card.\nWhen you draw 1 or more cards during the action phase: Give a Shield token to this unit.',
    printings: [
        { set: 'LAW', number: 52 },
    ],
});
