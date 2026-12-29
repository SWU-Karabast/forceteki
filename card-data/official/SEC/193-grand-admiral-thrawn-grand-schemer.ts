// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 904b68b91b456780
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2232791747',
    title: 'Grand Admiral Thrawn',
    subtitle: 'Grand Schemer',
    translatedTitles: { de: 'Großadmiral Thrawn', es: 'Gran almirante Thrawn', fr: 'Grand Amiral Thrawn', it: 'Grand\'Ammiraglio Thrawn' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 8,
    hp: 7,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: [],
    text: 'When Played: An opponent may choose a non-leader unit they control. If they do, this unit captures that unit. If they don\'t, ready this unit.\nWhen Defeated: A friendly unit captures an enemy non-leader unit in the same arena.',
    printings: [
        { set: 'SEC', number: 193 },
    ],
});
