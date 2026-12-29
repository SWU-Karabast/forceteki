// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: debb0f026fad98d2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5917432593',
    title: 'Grand Inquisitor',
    subtitle: 'Stories Travel Quickly',
    translatedTitles: { de: 'Großinquisitor', es: 'Gran Inquisidor', fr: 'Grand Inquisiteur', it: 'Grande Inquisitore' },
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 5,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['force', 'imperial', 'inquisitor'],
    keywords: ['shielded'],
    text: 'Action [Exhaust, use the Force (lose your Force token)]: Attack with a friendly unit. The defending unit gets –2/–0 for this attack.',
    deployBox: 'Shielded (When you deploy this leader, give a Shield token to him.)\nOn Attack: The defending unit gets –2/–0 for this attack.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'LOF', number: 14 },
    ],
});
