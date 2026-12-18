// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3dca7ab567903427
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4637578649',
    title: 'Darth Revan',
    subtitle: 'Scourge of the Old Republic',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['villainy'],
    traits: ['force', 'sith'],
    keywords: ['restore'],
    text: 'When a friendly unit attacks and defeats a unit: You may exhaust this leader. If you do, give an Experience token to that friendly unit.',
    deployBox: 'Restore 1\nWhen a friendly unit attacks and defeats a unit: You may give an Experience token to that friendly unit.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'LOF', number: 17 },
    ],
});
