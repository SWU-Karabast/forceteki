// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1763b01bdc9acb11
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2772051314',
    title: 'Tobias Beckett',
    subtitle: 'People are Predictable',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['cunning', 'vigilance'],
    traits: ['underworld'],
    keywords: [],
    text: 'Action [Exhaust]: Choose a friendly unit. An opponent takes control of it. If they do, create a Credit token.',
    deployBox: 'When Deployed: Defeat any number of units you own but don\'t control. For each unit defeated this way, create a Credit token and draw a card.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'LAW', number: 2 },
    ],
});
