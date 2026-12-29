// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 30bb5c69a3d924ff
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2579145458',
    title: 'Luke Skywalker',
    subtitle: 'Faithful Friend',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['force', 'rebel'],
    keywords: [],
    text: 'Action [1 resource, exhaust]: Give a Shield token to a [Heroism] unit you played this phase. ',
    deployBox: 'On Attack: You may give another unit a Shield token. ',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader. (Flip him, ready him, and move him to the ground arena.)',
    printings: [
        { set: 'SOR', number: 5 },
    ],
});
