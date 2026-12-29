// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d1fb2544bf851ec6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1141018768',
    title: 'Commission',
    translatedTitles: { de: 'Auftragsarbeit', es: 'Encargo', it: 'Incarico' },
    type: 'event',
    cost: 1,
    aspects: ['command'],
    traits: ['supply'],
    keywords: ['smuggle'],
    text: 'Search the top 10 cards of your deck for a Bounty Hunter, Item, or Transport card, reveal it, and draw it. (Put the other cards on the bottom of your deck in a random order.)\nSmuggle [3 resources Command]',
    printings: [
        { set: 'SHD', number: 127 },
    ],
});
