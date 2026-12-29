// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a7d2adc2df7e7d03
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6105987112',
    title: 'The Ghost',
    subtitle: 'Whale Watching',
    translatedTitles: { de: 'Ghost', es: 'Espíritu', fr: 'Ghost', it: 'Ghost' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 7,
    hp: 7,
    arena: 'space',
    aspects: ['aggression', 'heroism'],
    traits: ['rebel', 'spectre', 'transport', 'vehicle'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nWhen a friendly unit deals damage to an enemy base: If you have 7 or fewer cards in your hand, draw a card.',
    printings: [
        { set: 'IC27', number: 122 },
    ],
});
