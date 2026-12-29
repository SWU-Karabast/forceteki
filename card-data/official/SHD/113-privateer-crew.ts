// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1f7cd9597ed8e44e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2288926269',
    title: 'Privateer Crew',
    translatedTitles: { de: 'Freibeuter-Crew', es: 'Tripulación corsaria', fr: 'Équipage Corsaire', it: 'Banda di Corsari' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 2,
    arena: 'ground',
    aspects: ['command'],
    traits: ['underworld'],
    keywords: ['smuggle'],
    text: 'Smuggle [6 resources Command] (If this card is a resource, you may play it for its smuggle cost. Replace it with the top card of your deck.)\nWhen played using Smuggle: Give 3 Experience tokens to this unit.',
    printings: [
        { set: 'SHD', number: 113 },
    ],
});
