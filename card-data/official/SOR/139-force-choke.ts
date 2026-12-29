// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3088e6c57c3515a4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1446471743',
    title: 'Force Choke',
    translatedTitles: { de: 'Macht-Würgegriff', es: 'Estrangular con la Fuerza', fr: 'Étranglement de Force', it: 'Strangolamento di Forza' },
    type: 'event',
    cost: 2,
    aspects: ['aggression', 'villainy'],
    traits: ['force'],
    keywords: [],
    text: 'If you control a FORCE unit, this event costs 1 resource less to play.\nDeal 5 damage to a non-VEHICLE unit. That unit\'s controller draws a card.',
    printings: [
        { set: 'SOR', number: 139 },
    ],
});
