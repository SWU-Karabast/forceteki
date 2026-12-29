// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d5e8c9e68e7df8e7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8906788860',
    title: 'Hold For Questioning',
    translatedTitles: { de: 'Zur Befragung festnehmen', es: 'Someter a un interrogatorio', fr: 'Détenu pour Interrogatoire', it: 'Sotto Interrogatorio' },
    type: 'event',
    cost: 3,
    aspects: ['cunning', 'villainy'],
    traits: ['law'],
    keywords: [],
    text: 'Exhaust an enemy unit. If you do, look at its controller\'s hand and discard a card from it that shares an aspect with that unit.',
    printings: [
        { set: 'LAW', number: 217 },
    ],
});
