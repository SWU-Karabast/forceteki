// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c989f57e17a7bb42
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6635692731',
    title: 'Hutt\'s Henchmen',
    translatedTitles: { de: 'Handlanger des Hutten', es: 'Secuaces de los hutts', fr: 'Sbires des Hutt', it: 'Tirapiedi degli Hutt' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['villainy'],
    traits: ['underworld'],
    keywords: ['shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to it.)',
    printings: [
        { set: 'SHD', number: 240 },
    ],
});
