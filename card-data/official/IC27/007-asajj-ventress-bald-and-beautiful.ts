// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 31cf89eebf449459
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4854582613',
    title: 'Asajj Ventress',
    subtitle: 'Bald and Beautiful',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['force', 'separatist', 'sith'],
    keywords: ['saboteur'],
    text: 'Action [Exhaust]: Attack with a unit. After completing this attack, if the attacker survived, you may ready a resource.',
    deployBox: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)\nOn Attack: You may ready a resource.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'IC27', number: 7 },
    ],
});
