// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a3656b8e3322829a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9505461983',
    title: 'Princess Leia',
    subtitle: 'On a Diplomatic Mission',
    translatedTitles: { de: 'Prinzessin Leia', es: 'Princesa Leia', fr: 'Princesse Leia', it: 'Principessa Leia' },
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['official', 'rebel'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: Draw a card, then put a card from your hand on the top or bottom of your deck.',
    deployBox: 'On Attack: Draw a card, then put a card from your hand on the top or bottom of your deck.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader. (Flip her, ready her, and move her to the ground arena.',
    printings: [
        { set: 'IC27', number: 8 },
    ],
});
