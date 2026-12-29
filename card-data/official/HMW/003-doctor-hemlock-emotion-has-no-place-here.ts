// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 24db38096fbd2236
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3060442176',
    title: 'Doctor Hemlock',
    subtitle: 'Emotion Has No Place Here',
    translatedTitles: { de: 'Doktor Hemlock', fr: 'Docteur Hemlock', it: 'Dottor Hemlock' },
    type: 'leader',
    unique: true,
    cost: 6,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: Give a Weakness token to a unit without a Weakness token on it.',
    deployBox: 'On Attack: You may give a Weakness token to a unit.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'HMW', number: 3 },
    ],
});
