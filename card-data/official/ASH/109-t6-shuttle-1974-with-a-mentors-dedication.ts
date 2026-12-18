// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9eeb69565add7a0f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8889715574',
    title: 'T-6 Shuttle 1974',
    subtitle: 'With a Mentor\'s Dedication',
    type: 'unit',
    unique: true,
    cost: 4,
    power: 2,
    hp: 6,
    arena: 'space',
    aspects: ['command', 'heroism'],
    traits: ['jedi', 'transport', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nAction [Exhaust]: Give another unit +2/+2 for this phase. You may attack with that unit.',
    printings: [
        { set: 'ASH', number: 109 },
    ],
});
