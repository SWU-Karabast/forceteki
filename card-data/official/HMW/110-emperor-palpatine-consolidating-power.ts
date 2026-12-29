// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fcfa66fc3eac2be8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3322121916',
    title: 'Emperor Palpatine',
    subtitle: 'Consolidating Power',
    translatedTitles: { de: 'Imperator Palpatine', es: 'Emperador Palpatine', fr: 'Empereur Palpatine', it: 'Imperatore Palpatine' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 3,
    hp: 2,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['force', 'imperial', 'official', 'sith'],
    keywords: [],
    text: 'When Played: You may take control of an enemy non-leader unit that costs 3 or less. If you do, give 2 Weakness tokens to it.',
    printings: [
        { set: 'HMW', number: 110 },
    ],
});
