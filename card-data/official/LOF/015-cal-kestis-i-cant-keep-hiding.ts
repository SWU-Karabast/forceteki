// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e3174a4ba5f4adca
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6677799440',
    title: 'Cal Kestis',
    subtitle: 'I Can\'t Keep Hiding',
    type: 'leader',
    unique: true,
    cost: 4,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['force', 'fringe'],
    keywords: [],
    text: 'Action [Exhaust, use the Force (lose your Force token)]: An opponent chooses a ready unit they control. Exhaust that unit.',
    deployBox: 'On Attack: An opponent chooses a ready unit they control. Exhaust that unit.',
    epicAction: 'Epic Action: If you control 4 or more resources, deploy this leader.',
    printings: [
        { set: 'LOF', number: 15 },
    ],
});
