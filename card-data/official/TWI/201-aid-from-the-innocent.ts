// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a6119f963602388a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7510418786',
    title: 'Aid from the Innocent',
    translatedTitles: { de: 'Zivilisten um Hilfe bitten', es: 'Ayuda de los inocentes', fr: 'Assistance des Innocents', it: 'Aiuto dagli Innocenti' },
    type: 'event',
    cost: 5,
    aspects: ['cunning', 'heroism'],
    traits: ['gambit'],
    keywords: [],
    text: 'Search the top 10 cards of your deck for 2 Heroism non-unit cards and discard them. (Put the other cards on the bottom of your deck in a random order.)\nFor this phase, you may play the discarded cards, and they each cost 2 resources less.',
    printings: [
        { set: 'TWI', number: 201 },
    ],
});
