// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 463b1a40620a3345
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8437499257',
    title: 'Vermillion',
    subtitle: 'Qi\'ra\'s Auction House',
    translatedTitles: { es: 'Bermellón' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 5,
    hp: 7,
    arena: 'space',
    aspects: ['cunning', 'villainy'],
    traits: ['capital ship', 'underworld', 'vehicle'],
    keywords: [],
    text: 'When Attack Ends: If this unit survived, reveal the top card of a deck, then choose a player. They may play the revealed card for free. If they do, a different player creates Credit tokens equal to that card\'s cost.',
    printings: [
        { set: 'LAW', number: 215 },
    ],
});
