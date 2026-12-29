// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: faaf14d24db00442
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5495312929',
    title: 'Omega',
    subtitle: 'Close Your Eyes and Focus',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 2,
    hp: 7,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['clone'],
    keywords: ['grit'],
    text: 'Action [1 resource, Exhaust]: Attack with a Heroism unit. It gains Grit for this attack. (It gets +1/+0 for each damage on it.)',
    deployBox: 'Other friendly Heroism units gain Grit.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'HMW', number: 6 },
    ],
});
