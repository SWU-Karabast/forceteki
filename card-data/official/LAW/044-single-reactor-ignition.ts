// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 95f0ae6c37ac6dcb
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5657954810',
    title: 'Single Reactor Ignition',
    translatedTitles: { de: 'Einzelne Reaktorzündung', es: 'Un único encendido del reactor', fr: 'Allumage Primaire du Réacteur', it: 'Ignizione di un Solo Reattore' },
    type: 'event',
    cost: 8,
    aspects: ['aggression', 'vigilance', 'villainy'],
    traits: ['disaster', 'tactic'],
    keywords: [],
    text: 'Defeat all units. For each enemy unit defeated this way, deal 1 damage to its controller\'s base.',
    printings: [
        { set: 'LAW', number: 44 },
    ],
});
