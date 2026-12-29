// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b19a01f0ef04bf47
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9097316363',
    title: 'Emperor Palpatine',
    subtitle: 'Master of the Dark Side',
    translatedTitles: { de: 'Imperator Palpatine', es: 'Emperador Palpatine', fr: 'Empereur Palpatine', it: 'Imperatore Palpatine' },
    type: 'unit',
    unique: true,
    cost: 8,
    power: 6,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['force', 'imperial', 'official', 'sith'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nWhen Played: Deal 6 damage divided as you choose among enemy units.',
    printings: [
        { set: 'SOR', number: 135 },
    ],
});
