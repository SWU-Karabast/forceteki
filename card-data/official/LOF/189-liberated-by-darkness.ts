// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 24d049ac02931d0e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7691597101',
    title: 'Liberated by Darkness',
    translatedTitles: { de: 'Die Dunkelheit wird Euch befreien', es: 'Liberada por la oscuridad', fr: 'Libéré par les Ténèbres', it: 'Liberare dalle Tenebre' },
    type: 'event',
    cost: 5,
    aspects: ['cunning', 'villainy'],
    traits: ['force'],
    keywords: [],
    text: 'Use the Force (lose your Force token). If you do, take control of a non-leader unit. At the start of the regroup phase, its owner takes control of it.',
    printings: [
        { set: 'LOF', number: 189 },
    ],
});
