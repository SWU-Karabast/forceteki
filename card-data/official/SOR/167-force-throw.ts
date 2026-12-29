// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1d97277b7becbcfe
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1705806419',
    title: 'Force Throw',
    translatedTitles: { de: 'Macht-Wurf', es: 'Lanzar con la Fuerza', fr: 'Projection de Force', it: 'Lancio Telecinetico' },
    type: 'event',
    cost: 1,
    aspects: ['aggression'],
    traits: ['force'],
    keywords: [],
    text: 'Choose a player. That player discards a card from their hand. Then, if you control a FORCE unit, you may deal damage to a unit equal to the cost of the discarded card.',
    printings: [
        { set: 'SOR', number: 167 },
    ],
});
