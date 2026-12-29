// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f2906b9b0fdcb7f8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9483244696',
    title: 'Weequay Pirate Gang',
    translatedTitles: { de: 'Weequay-Piratenbande', es: 'Piratas weequay', fr: 'Gang de Pirates Weequay', it: 'Gang di Pirati Weequay' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['command'],
    traits: ['underworld'],
    keywords: ['ambush', 'smuggle'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nSmuggle [5 resources Command] (If this card is a resource, you may play it for its smuggle cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SHD', number: 119 },
    ],
});
