// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a1497a7a5dd51ec7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8865072142',
    title: 'Ahsoka Tano',
    subtitle: 'I Have an Idea',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['force'],
    keywords: ['raid'],
    text: 'When you play an event: You may exhaust this leader. If you do, look at the top card of your deck. You may play it (paying its cost), discard it, or leave it on top of your deck.',
    deployBox: 'Raid 1 (This unit gets +1/+0 while attacking.)\nWhen Attack Ends: Look at the top card of your deck. You may play it, discard it, or leave it on top of your deck. If you play it, it costs 1 resource less.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'TS26', number: 8 },
    ],
});
