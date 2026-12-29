// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 52952b2d1fd3822b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0388707918',
    title: 'PreMor Personnel Carrier',
    translatedTitles: { de: 'Pre-Mor-Personentransporter', es: 'Transporte de personal de PreMor', fr: 'Transport de Troupes de PreMor', it: 'Trasporto Personale Pre-Mor' },
    type: 'unit',
    cost: 8,
    power: 6,
    hp: 6,
    arena: 'space',
    aspects: ['command', 'villainy'],
    traits: ['transport', 'vehicle'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nWhen Played: Give this unit an Experience token for each ground unit you control.',
    printings: [
        { set: 'SEC', number: 89 },
    ],
});
