// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ecbe38bf6957020d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9921128444',
    title: 'General Hux',
    subtitle: 'No Terms, No Surrender',
    translatedTitles: { fr: 'Général Hux', it: 'Generale Hux' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 1,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['first order', 'official'],
    keywords: ['raid'],
    text: 'Each other friendly First Order unit gains Raid 1. (They get +1/+0 while attacking.)\nAction [Exhaust]: If you played a First Order card this phase, draw a card.',
    printings: [
        { set: 'JTL', number: 134 },
    ],
});
