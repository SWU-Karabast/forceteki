// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7891a8680d2d069a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1629218824',
    title: 'Baylan Skoll',
    subtitle: 'Power Beyond Dream',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['force'],
    keywords: ['sentinel'],
    text: 'Action [1 resource, Exhaust]: Give a friendly unit +2/+2 for this phase if it\'s the only unit you control in its arena.',
    deployBox: 'On Attack: You may give a friendly unit +2/+2 and Sentinel for this phase if it\'s the only non-leader unit you control in its arena. (Enemy units in its arena must attack a Sentinel when they attack you.)',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'ASH', number: 3 },
    ],
});
