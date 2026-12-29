// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 38192277e0dafb4d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5222380842',
    title: 'Darth Vader',
    subtitle: 'No One to Stop Us',
    translatedTitles: { fr: 'Dark Vador' },
    type: 'leader',
    unique: true,
    cost: 7,
    power: 5,
    hp: 7,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['force', 'imperial', 'sith'],
    keywords: [],
    text: 'Action [1 resource, Exhaust, defeat a friendly unit]: Draw a card and heal 2 damage from your base.',
    deployBox: 'On Attack: You may defeat another friendly unit. If you do, draw a card and heal 2 damage from your base.',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader. (Flip him, ready him, and move him to the ground arena.',
    printings: [
        { set: 'IC27', number: 1 },
    ],
});
