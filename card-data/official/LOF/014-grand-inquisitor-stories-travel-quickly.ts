// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4e240627ca0f1127
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5917432593',
    title: 'Grand Inquisitor',
    subtitle: 'Stories Travel Quickly',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 5,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['force', 'imperial', 'inquisitor'],
    keywords: ['shielded'],
    text: 'Action [Exhaust, use the Force (lose your Force token)]: Attack with a friendly unit. The defender gets –2/–0 for this attack.',
    deployBox: 'Shielded (When you deploy this leader, give a Shield token to him.)\nOn Attack: The defender gets –2/–0 for this attack.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'LOF', number: 14 },
    ],
});
