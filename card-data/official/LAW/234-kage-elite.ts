// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 14b7bc33c2afceb2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6715387845',
    title: 'Kage Elite',
    translatedTitles: { de: 'Kage-Elitekämpfer', es: 'Kage de élite', fr: 'Élite des Kage', it: 'Elite Kage' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['fringe'],
    keywords: ['raid', 'saboteur'],
    text: 'Raid 2 (This unit gets +2/+0 while attacking.)\nSaboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'LAW', number: 234 },
    ],
});
