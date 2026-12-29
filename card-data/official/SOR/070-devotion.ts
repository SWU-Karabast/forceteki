// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b200b2e593f395b1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8788948272',
    title: 'Devotion',
    translatedTitles: { de: 'Einsatzbereitschaft', es: 'Devoción', fr: 'Dévotion', it: 'Devozione' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['vigilance'],
    traits: ['innate'],
    keywords: ['restore'],
    text: 'Attached unit gains Restore 2. (When this unit attacks, heal 2 damage from its controller\'s base.)',
    printings: [
        { set: 'SOR', number: 70 },
        { set: 'HMW', number: 96 },
    ],
});
