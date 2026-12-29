// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7034db9c58cccd95
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2995807621',
    title: 'Trench Run',
    translatedTitles: { de: 'Durch den Todessterngraben', es: 'Asalto a la trinchera', fr: 'Course dans la Tranchée', it: 'Incursione nel Canale' },
    type: 'event',
    cost: 1,
    aspects: ['aggression', 'heroism'],
    traits: ['gambit'],
    keywords: [],
    text: 'Attack with a Fighter unit. For this attack, it gets +4/+0 and gains: “On Attack: Discard 2 cards from the defending player\'s deck. Deal unpreventable damage equal to the difference in the discarded cards\' costs to this unit.”',
    printings: [
        { set: 'JTL', number: 156 },
    ],
});
