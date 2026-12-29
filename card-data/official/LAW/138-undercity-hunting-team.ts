// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: bcbef4a8f2e76a1b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3046952481',
    title: 'Undercity Hunting Team',
    translatedTitles: { de: 'Unterstadt-Jagdtrupp', es: 'Cazadores de los Subterráneos', fr: 'Équipe de Traque de la Ville Basse', it: 'Squadra di Caccia dei Bassifondi' },
    type: 'unit',
    cost: 5,
    power: 5,
    hp: 5,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['bounty hunter', 'underworld'],
    keywords: [],
    text: 'When Played: Search the top 5 cards of your deck for a Bounty Hunter unit, reveal it, and draw it. (Put the other cards on the bottom of your deck in a random order.)',
    printings: [
        { set: 'LAW', number: 138 },
    ],
});
