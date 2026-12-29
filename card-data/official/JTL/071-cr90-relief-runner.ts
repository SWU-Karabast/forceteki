// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1daf9adec059147f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7610382003',
    title: 'CR90 Relief Runner',
    translatedTitles: { de: 'CR90-Hilfsgüterschmuggler', es: 'Corbeta CR90 de socorro', fr: 'CR90 Humanitaire', it: 'Corvetta CR90 da Soccorso' },
    type: 'unit',
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['capital ship', 'rebel', 'vehicle'],
    keywords: ['restore'],
    text: 'Restore 2 (When this unit attacks, heal 2 damage from your base.)\nWhen Defeated: Heal up to 3 damage from a unit or base.',
    printings: [
        { set: 'JTL', number: 71 },
    ],
});
