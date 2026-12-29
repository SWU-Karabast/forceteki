// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 093d0c22d15c4856
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4566580942',
    title: 'Admiral Piett',
    subtitle: 'Captain of the Executor',
    translatedTitles: { es: 'Almirante Piett', fr: 'Amiral Piett', it: 'Ammiraglio Piett' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 1,
    hp: 4,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: ['ambush'],
    text: 'Each friendly non-leader unit that costs 6 or more gains Ambush. (When you play that unit, it may attack an enemy unit.)',
    printings: [
        { set: 'SOR', number: 79 },
    ],
});
