// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ca4fd16b6ca67387
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7704416113',
    title: 'Starlit Purrgil',
    translatedTitles: { de: 'Purrgil im Sternenlicht', es: 'Purrgil sideral', fr: 'Purrgil Illuminé', it: 'Purrgil Illuminato dalle Stelle' },
    type: 'unit',
    cost: 6,
    power: 4,
    hp: 5,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['creature'],
    keywords: ['restore'],
    text: 'Restore 2 (When this unit attacks, heal 2 damage from your base.)\nWhen Played: You may exhaust a unit.',
    printings: [
        { set: 'HMW', number: 92 },
    ],
});
