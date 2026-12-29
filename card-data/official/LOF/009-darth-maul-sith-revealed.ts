// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 04931fd2dda8064e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0024560758',
    title: 'Darth Maul',
    subtitle: 'Sith Revealed',
    translatedTitles: { fr: 'Dark Maul' },
    type: 'leader',
    unique: true,
    cost: 6,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['force', 'sith'],
    keywords: [],
    text: 'Action [Exhaust, use the Force (lose your Force token)]: Deal 1 damage to a unit and 1 damage to a different unit.',
    deployBox: 'On Attack: Deal 1 damage to a unit and 1 damage to a different unit.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'LOF', number: 9 },
    ],
});
