// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6a15190f24bf983e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3850988543',
    title: 'Grand Admiral Thrawn',
    subtitle: 'Listen to Me Carefully',
    translatedTitles: { de: 'Großadmiral Thrawn', es: 'Gran almirante Thrawn', fr: 'Grand Amiral Thrawn', it: 'Grand\'Ammiraglio Thrawn' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: ['sentinel'],
    text: 'When Played/On Attack/When Defeated: You may give an Experience token to another friendly unit. It gains Sentinel for this phase.',
    printings: [
        { set: 'IC27', number: 24 },
    ],
});
