// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e3ec9dd61f28f2bc
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2872203891',
    title: 'General Grievous',
    subtitle: 'General of the Droid Armies',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 8,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['official', 'separatist'],
    keywords: ['sentinel'],
    text: 'Action [Exhaust]: Give a Droid unit Sentinel for this phase. (Units in its arena can\'t attack your non-Sentinel units or your base.)',
    deployBox: 'On Attack: You may give a Droid unit +1/+0 and Sentinel for this phase.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader. (Flip him, ready him, and move him to the ground arena.)',
    printings: [
        { set: 'TWI', number: 15 },
    ],
});
