// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 31af852f5a584887
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9155536481',
    title: 'Jango Fett',
    subtitle: 'Concealing the Conspiracy',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 7,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['bounty hunter', 'underworld'],
    keywords: [],
    text: 'When a friendly unit deals damage to an enemy unit: You may exhaust this leader. If you do, exhaust that enemy unit.',
    deployBox: 'When a friendly unit deals damage to an enemy unit: You may exhaust that unit.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'TWI', number: 16 },
    ],
});
