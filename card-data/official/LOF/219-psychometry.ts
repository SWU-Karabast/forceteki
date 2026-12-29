// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a7d8c5dc99693d49
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0978531185',
    title: 'Psychometry',
    translatedTitles: { de: 'Macht-Echo spüren', es: 'Psicometría', fr: 'Psychométrie', it: 'Psicometria' },
    type: 'event',
    cost: 1,
    aspects: ['cunning'],
    traits: ['force'],
    keywords: [],
    text: 'Choose another card in your discard pile. Search the top 5 cards of your deck for a card that shares a trait with the chosen card, reveal it, and draw it. (Put the other cards on the bottom of your deck in a random order.)',
    printings: [
        { set: 'LOF', number: 219 },
    ],
});
