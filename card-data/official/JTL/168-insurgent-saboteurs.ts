// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0aeac4dea765a154
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3310100725',
    title: 'Insurgent Saboteurs',
    translatedTitles: { de: 'Aufständische Saboteure', es: 'Saboteadores insurgentes', fr: 'Saboteurs Insurgés', it: 'Sabotatori Rivoluzionari' },
    type: 'unit',
    cost: 6,
    power: 6,
    hp: 5,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['rebel', 'trooper'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)\nOn Attack: You may defeat an upgrade.',
    printings: [
        { set: 'JTL', number: 168 },
        { set: 'IC27', number: 132 },
    ],
});
