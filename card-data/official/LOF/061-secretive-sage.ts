// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3a84169f2f8aa522
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8601222247',
    title: 'Secretive Sage',
    translatedTitles: { de: 'Verschwiegener Gelehrter', es: 'Sabio reservado', fr: 'Sage Discret', it: 'Saggio Riservato' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 2,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['force', 'fringe'],
    keywords: ['shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to it.)',
    printings: [
        { set: 'LOF', number: 61 },
    ],
});
