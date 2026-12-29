// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: dafc1f7a46c6e80d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9389694773',
    title: 'Darth Vader',
    subtitle: 'Don\'t Fail Me Again',
    translatedTitles: { fr: 'Dark Vador' },
    type: 'leader',
    unique: true,
    cost: 6,
    power: 3,
    hp: 8,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['force', 'imperial', 'sith'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: Deal 1 damage to a base.',
    deployBox: 'On Attack: Deal 2 damage to a base.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader. (Flip him, ready him, and move him to the ground arena.)',
    printings: [
        { set: 'IBH', number: 53 },
    ],
});
