// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c147ef7edc8c6a05
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4920555371',
    title: 'Reckless Rebel',
    translatedTitles: { de: 'Waghalsiger Rebell', es: 'Rebelde temerario', fr: 'Rebelle Téméraire', it: 'Ribelle Spericolato' },
    type: 'unit',
    cost: 1,
    power: 2,
    hp: 1,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['rebel', 'twi\'lek'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'SEC', number: 160 },
        { set: 'IC27', number: 128 },
    ],
});
