// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5608fbd60eed72c8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4299826378',
    title: 'Kylo Ren',
    subtitle: 'Supreme Leader',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 5,
    hp: 3,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['first order', 'force', 'official'],
    keywords: [],
    text: 'Action [Exhaust, discard a card from your hand]: Give an Experience token to a unit.',
    deployBox: 'When Deployed: You may return a unit from your discard pile to your hand.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'IC27', number: 3 },
    ],
});
