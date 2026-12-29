// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 021ac8e16fe29fab
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8015738064',
    title: 'Cassian Andor',
    subtitle: 'Climb!',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 6,
    hp: 2,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['rebel'],
    keywords: ['overwhelm'],
    text: 'Friendly units that have damaged an opponent\'s base this phase can\'t be attacked (unless they have Sentinel).',
    deployBox: 'Overwhelm\nWhile you have the initiative, this unit isn\'t defeated by having no remaining HP and can\'t be defeated by enemy card abilities.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'SEC', number: 12 },
    ],
});
