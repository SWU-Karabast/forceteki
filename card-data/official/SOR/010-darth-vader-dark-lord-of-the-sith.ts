// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 319b3e0d7bb21470
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6088773439',
    title: 'Darth Vader',
    subtitle: 'Dark Lord of the Sith',
    translatedTitles: { fr: 'Dark Vador' },
    type: 'leader',
    unique: true,
    cost: 7,
    power: 5,
    hp: 8,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['force', 'imperial', 'sith'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: If you played a Villainy card this phase, deal 1 damage to a unit and 1 damage to a base.',
    deployBox: 'On Attack: You may deal 2 damage to a unit.',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader. (Flip him, ready him, and move him to the ground arena.)',
    printings: [
        { set: 'SOR', number: 10 },
    ],
});
