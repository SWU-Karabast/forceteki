// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 426f5a01d37da6ce
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5696041568',
    title: 'Triple Dark Raid',
    translatedTitles: { de: 'Dreifachschatten', es: 'Ataque durante la triple oscuridad', fr: 'Assaut Triples Ténèbres', it: 'Assalto al Triplo Oscuro' },
    type: 'event',
    cost: 3,
    aspects: ['cunning', 'villainy'],
    traits: ['tactic'],
    keywords: [],
    text: 'Search the top 7 cards of your deck for a Vehicle and play it. (Put the other cards on the bottom of your deck in a random order.) It costs 5 resources less and enters play ready. Return it to its owner\'s hand at the end of the phase.',
    printings: [
        { set: 'SHD', number: 194 },
    ],
});
