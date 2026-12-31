// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4f9d2a68c3f7874d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5440730550',
    title: 'Lando Calrissian',
    subtitle: 'With Impeccable Taste',
    type: 'leader',
    unique: true,
    cost: 4,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['underworld'],
    keywords: ['smuggle'],
    text: 'Action [Exhaust]: Play a card using Smuggle. It costs 2 resources less. Defeat a resource you own and control.',
    deployBox: 'Action: Play a card using Smuggle. It costs 2 resources less. Defeat a resource you own and control. Use this ability only once each round.',
    epicAction: 'Epic Action: If you control 4 or more resources, deploy this leader.',
    printings: [
        { set: 'SHD', number: 17 },
    ],
});
