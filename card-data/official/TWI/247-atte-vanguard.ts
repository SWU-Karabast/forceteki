// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4ae4dca070aeeb4d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5350889336',
    title: 'AT-TE Vanguard',
    translatedTitles: { de: 'AT-TE an der Front', es: 'Vanguardia de AT-TE', fr: 'Avant-Garde RT-TT', it: 'AT-TE d\'Avanguardia' },
    type: 'unit',
    cost: 8,
    power: 6,
    hp: 9,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['republic', 'vehicle', 'walker'],
    keywords: ['restore'],
    text: 'Restore 3 (When this unit attacks, heal 3 damage from your base.)\nWhen Defeated: Create 2 Clone Trooper tokens.',
    printings: [
        { set: 'TWI', number: 247 },
    ],
});
