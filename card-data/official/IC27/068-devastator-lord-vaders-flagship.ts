// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9f80f464259f7979
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7201656838',
    title: 'Devastator',
    subtitle: 'Lord Vader\'s Flagship',
    translatedTitles: { es: 'Devastador' },
    type: 'unit',
    unique: true,
    cost: 10,
    power: 9,
    hp: 9,
    arena: 'space',
    aspects: ['command', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: ['overwhelm'],
    text: 'Overwhelm\nWhen Played: Search the top 5 cards of your deck for a Villainy unit that costs 12 or less and play it for free. (Put the other cards on the bottom of your deck in a random order.)',
    printings: [
        { set: 'IC27', number: 68 },
    ],
});
