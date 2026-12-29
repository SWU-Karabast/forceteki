// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b33f68332b3ebb79
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1227888563',
    title: 'Sense Through the Force',
    translatedTitles: { de: 'Durch die Macht spüren', es: 'Percibir mediante la Fuerza', fr: 'Ressentir à Travers la Force', it: 'Percepire Tramite la Forza' },
    type: 'event',
    cost: 2,
    aspects: ['cunning'],
    traits: ['force'],
    keywords: [],
    text: 'Choose a number, then search the top 5 cards of your deck for a card, reveal it, and draw it. If its cost is the chosen number, you may give 3 Advantage tokens to a Force unit.',
    printings: [
        { set: 'ASH', number: 235 },
    ],
});
