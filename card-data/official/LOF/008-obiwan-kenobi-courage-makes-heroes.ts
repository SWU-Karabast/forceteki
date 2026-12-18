// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5eaddeef00388dae
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2693401411',
    title: 'Obi-Wan Kenobi',
    subtitle: 'Courage Makes Heroes',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['force', 'jedi', 'republic'],
    keywords: [],
    text: 'Action [Exhaust, use the Force (lose your Force token)]: Give an Experience token to a unit without an Experience token on it.',
    deployBox: 'On Attack: You may give an Experience token to another unit without an Experience token on it.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'LOF', number: 8 },
    ],
});
