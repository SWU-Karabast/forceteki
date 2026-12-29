// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8d048d0bf5b31f30
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1806895869',
    title: 'Darth Maul',
    subtitle: 'Mechanism of Menace',
    translatedTitles: { fr: 'Dark Maul' },
    type: 'leader',
    unique: true,
    cost: 5,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['force', 'sith'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: Deal 1 damage to a unit.',
    deployBox: 'On Attack: You may deal 1 damage to a unit.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'IC27', number: 5 },
    ],
});
