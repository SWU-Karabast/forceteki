// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 67fe0f8a62227bb1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2292638343',
    title: 'General Grievous',
    subtitle: 'Crush Them!',
    translatedTitles: { fr: 'Général Grievous', it: 'Generale Grievous' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 0,
    hp: 0,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['official', 'separatist'],
    keywords: ['sentinel'],
    text: 'This unit gets +1/+1 for each resource you control.\nWhile this unit is undamaged, he gains Sentinel. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'TS26', number: 50 },
    ],
});
