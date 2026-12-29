// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 95e4b8614b16545b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2872203891',
    title: 'General Grievous',
    subtitle: 'General of the Droid Armies',
    translatedTitles: { fr: 'Général Grievous', it: 'Generale Grievous' },
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 8,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['official', 'separatist'],
    keywords: ['sentinel'],
    text: 'Action [Exhaust]: Give a Droid unit Sentinel for this phase. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    deployBox: 'On Attack: You may give a Droid unit +1/+0 and Sentinel for this phase.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader. (Flip him, ready him, and move him to the ground arena.)',
    printings: [
        { set: 'TWI', number: 15 },
    ],
});
