// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1ec5708ae66ae545
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8580514429',
    title: 'Pillio Star Compass',
    translatedTitles: { de: 'Pillio-Sternenkompass', es: 'Brújula estelar de Pillio', fr: 'Boussole Stellaire de Pillio', it: 'Astrobussola di Pillio' },
    type: 'upgrade',
    unique: true,
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['command'],
    traits: ['item'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\nWhen Played: Search the top 3 cards of your deck for a unit, reveal it, and draw it. (Put the other cards on the bottom of your deck in a random order).',
    printings: [
        { set: 'LOF', number: 122 },
    ],
});
