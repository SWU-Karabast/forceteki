// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7cb21581989c3de1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8401985446',
    title: 'Topple the Summit',
    translatedTitles: { de: 'Gipfelsturm', es: 'Derribar la cumbre', fr: 'Renverser le Sommet', it: 'Rovesciare il Vertice' },
    type: 'event',
    cost: 5,
    aspects: ['aggression'],
    traits: ['plan'],
    keywords: ['plot'],
    text: 'Deal 3 damage to each damaged unit.\nPlot (When you deploy a leader, you may play this card from your resources, paying its cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SEC', number: 183 },
    ],
});
