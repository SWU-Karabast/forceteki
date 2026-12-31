// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d26e874bedf1e197
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8536024453',
    title: 'Anakin Skywalker',
    subtitle: 'Tempted by the Dark Side',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['force', 'jedi', 'republic'],
    keywords: [],
    text: 'Action [Exhaust, use the Force (lose your Force token)]: Play a Villainy non-unit card from your hand, ignoring its aspect penalties.',
    deployBox: 'Action [use the Force]: Play a Villainy non-unit card from your hand, ignoring its aspect penalties.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'LOF', number: 18 },
    ],
});
