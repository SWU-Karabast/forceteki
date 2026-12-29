// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 11df57197756a294
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6776733024',
    title: 'General Veers',
    subtitle: 'Leading the Assault',
    translatedTitles: { fr: 'Général Veers', it: 'Generale Veers' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: [],
    text: 'When Played: If you control a Vigilance unit, deal 2 damage to an enemy base and heal 2 damage from your base.',
    printings: [
        { set: 'IBH', number: 68 },
        { set: 'IC27', number: 105 },
    ],
});
