// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: dbe8d3bff31889e8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3669925252',
    title: 'Governor Pryce',
    subtitle: 'Tyrant of Lothal',
    translatedTitles: { de: 'Gouverneurin Pryce', es: 'Gobernadora Pryce', fr: 'Gouverneur Pryce', it: 'Governatrice Pryce' },
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: [],
    text: 'Action [1 resource, Exhaust]: Ready a token unit.',
    deployBox: 'This unit gets +1/+0 for each ready friendly token unit.\nOn Attack: Create a Spy token.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'SEC', number: 11 },
    ],
});
