// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4e59326d8c451616
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7168890908',
    title: 'Always a Bigger Fish',
    translatedTitles: { de: 'Es gibt immer einen noch größeren Fisch', es: 'Siempre hay un pez más grande', fr: 'Toujours un Plus Gros Poisson', it: 'C\'è Sempre un Pesce Più Grosso' },
    type: 'event',
    cost: 2,
    aspects: ['vigilance'],
    traits: ['innate'],
    keywords: [],
    text: 'Defeat a friendly Creature unit. If you do, play a Creature unit that costs up to 3 more than the defeated unit from your hand for free.',
    printings: [
        { set: 'HMW', number: 99 },
    ],
});
