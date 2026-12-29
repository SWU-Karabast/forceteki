// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d57b417938d1c486
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5752414373',
    title: 'Millennium Falcon',
    subtitle: 'Lando\'s Pride',
    translatedTitles: { de: 'Millennium Falke', es: 'Halcón Milenario', fr: 'Faucon Millenium' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 5,
    hp: 5,
    arena: 'space',
    aspects: ['cunning', 'heroism'],
    traits: ['transport', 'underworld', 'vehicle'],
    keywords: ['ambush', 'smuggle'],
    text: 'If you play this unit from your hand, it gains Ambush for this phase.\nSmuggle [6 resources Cunning Heroism] (If this card is a resource, you may play her for her smuggle cost. Replace her with the top card of your deck.)',
    printings: [
        { set: 'SHD', number: 204 },
    ],
});
