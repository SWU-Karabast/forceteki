// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b931a2f1dd6d3405
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2027289177',
    title: 'Escort Skiff',
    translatedTitles: { de: 'Eskort-Segelbarke', es: 'Esquife de escolta', fr: 'Esquif d\'Escorte', it: 'Skiff di Scorta' },
    type: 'unit',
    cost: 4,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['command'],
    traits: ['speeder', 'underworld', 'vehicle'],
    keywords: ['ambush'],
    text: 'While you control another Command unit, this unit gains Ambush. (When you play this unit, it may attack an enemy unit.)',
    printings: [
        { set: 'SOR', number: 114 },
    ],
});
