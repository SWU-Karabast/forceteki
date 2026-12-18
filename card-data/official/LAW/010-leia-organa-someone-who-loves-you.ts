// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 03c5a109faf23a65
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3859010573',
    title: 'Leia Organa',
    subtitle: 'Someone Who Loves You',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 2,
    hp: 2,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['rebel'],
    keywords: ['overwhelm'],
    text: 'Action [2 resources, Exhaust]: For this phase, give a unit +1/+1 for each different aspect it has.',
    deployBox: 'Overwhelm\nWhen Deployed: Choose a unit. Give an Experience token to that unit for each different aspect among units you control.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'LAW', number: 10 },
    ],
});
