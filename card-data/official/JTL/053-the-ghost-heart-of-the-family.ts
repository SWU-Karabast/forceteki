// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 71a42f155d6b8c2e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5763330426',
    title: 'The Ghost',
    subtitle: 'Heart of the Family',
    translatedTitles: { de: 'Ghost', es: 'Espíritu', fr: 'Ghost', it: 'Ghost' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 5,
    hp: 6,
    arena: 'space',
    aspects: ['heroism', 'vigilance'],
    traits: ['rebel', 'spectre', 'transport', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Each other friendly Spectre unit gains this unit\'s keywords.\nWhile this unit is upgraded, it gains Sentinel.',
    printings: [
        { set: 'JTL', number: 53 },
    ],
});
