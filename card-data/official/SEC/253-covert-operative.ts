// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4960a260bbb95d59
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4054219737',
    title: 'Covert Operative',
    translatedTitles: { de: 'Geheimagent', es: 'Agente encubierto', fr: 'Agent Infiltré', it: 'Agente Sotto Copertura' },
    type: 'unit',
    cost: 4,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['rebel'],
    keywords: [],
    text: 'When Played: This unit captures an enemy non-leader unit that costs 2 or less. (Put the captured card facedown under this unit until this unit leaves play.)',
    printings: [
        { set: 'SEC', number: 253 },
    ],
});
