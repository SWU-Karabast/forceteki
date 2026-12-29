// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2c94f66d2b637b85
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9261531867',
    title: 'Emperor Palpatine',
    subtitle: 'According to My Design',
    translatedTitles: { de: 'Imperator Palpatine', es: 'Emperador Palpatine', fr: 'Empereur Palpatine', it: 'Imperatore Palpatine' },
    type: 'leader',
    unique: true,
    cost: 7,
    power: 4,
    hp: 8,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['force', 'imperial', 'official', 'sith'],
    keywords: [],
    text: 'Action [Exhaust]: Choose an exhausted friendly unit. Give an Advantage token to it for each other friendly unit.',
    deployBox: 'On Attack: You may choose another exhausted friendly unit. If you do, give an Advantage token to it for each other friendly unit.',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
    printings: [
        { set: 'ASH', number: 15 },
    ],
});
