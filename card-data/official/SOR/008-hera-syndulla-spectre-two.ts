// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b1786caab723b2f8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7440067052',
    title: 'Hera Syndulla',
    subtitle: 'Spectre Two',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['rebel', 'spectre', 'twi\'lek'],
    keywords: [],
    text: 'Ignore the aspect penalty on SPECTRE cards you play.',
    deployBox: 'Ignore the aspect penalty on SPECTRE cards you play.\n\nOn Attack: You may give an Experience token to another unique unit.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'SOR', number: 8 },
    ],
});
