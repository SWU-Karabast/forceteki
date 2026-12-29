// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: dc25d8b421af1c86
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3113478203',
    title: 'Stormtrooper Patrol',
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'trooper'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nWhile you control another unit that costs 3 or more, this unit gets +2/+0.',
    printings: [
        { set: 'HMW', number: 107 },
    ],
});
