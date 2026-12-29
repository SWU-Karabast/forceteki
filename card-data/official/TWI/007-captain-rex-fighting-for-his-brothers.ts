// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: bfd4903f829b4b32
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7734824762',
    title: 'Captain Rex',
    subtitle: 'Fighting For His Brothers',
    translatedTitles: { es: 'Capitán Rex', fr: 'Capitaine Rex', it: 'Capitano Rex' },
    type: 'leader',
    unique: true,
    cost: 5,
    power: 2,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['clone', 'republic', 'trooper'],
    keywords: [],
    text: 'Action [2 resources, Exhaust]: If a friendly unit attacked this phase, create a Clone Trooper token.',
    deployBox: 'When Deployed: Create a Clone Trooper token.\nEach other friendly Trooper unit gets +0/+1.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'TWI', number: 7 },
    ],
});
