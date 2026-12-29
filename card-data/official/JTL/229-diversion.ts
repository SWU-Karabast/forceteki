// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: efe27811ca6027ce
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7214707216',
    title: 'Diversion',
    translatedTitles: { de: 'Ablenkungsmanöver', es: 'Distracción', it: 'Distrazione' },
    type: 'event',
    cost: 1,
    aspects: ['cunning'],
    traits: ['gambit'],
    keywords: ['sentinel'],
    text: 'Give a unit Sentinel for this phase. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'JTL', number: 229 },
    ],
});
