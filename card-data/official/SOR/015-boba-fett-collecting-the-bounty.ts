// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3fa1aeae949a346a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4626028465',
    title: 'Boba Fett',
    subtitle: 'Collecting the Bounty',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['bounty hunter', 'underworld'],
    keywords: [],
    text: 'When an enemy unit leaves play: You may exhaust this leader. If you do, ready a resource.',
    deployBox: 'When Attack Ends: If this unit survived and an enemy unit left play this phase, ready up to 2 resources.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'SOR', number: 15 },
    ],
});
