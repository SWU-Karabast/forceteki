// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e4f8113467f834e0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7077983867',
    title: 'Ahsoka Tano',
    subtitle: 'Fighting For Peace',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['force', 'fringe'],
    keywords: ['sentinel'],
    text: 'Action [Exhaust, use the Force (lose your Force token)]: Give a friendly unit Sentinel for this phase. (Enemy units in its arena must attack a sentinel when they attack you.)',
    deployBox: 'On Attack: You may give a friendly unit Sentinel for this phase.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'LOF', number: 3 },
    ],
});
