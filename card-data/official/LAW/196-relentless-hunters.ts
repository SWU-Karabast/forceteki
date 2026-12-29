// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a48879cd9bc63057
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4882267184',
    title: 'Relentless Hunters',
    translatedTitles: { de: 'Unnachgiebige Jäger', es: 'Cazadores implacables', fr: 'Traqueurs Acharnés', it: 'Cacciatori Implacabili' },
    type: 'unit',
    cost: 4,
    power: 5,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['bounty hunter'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'LAW', number: 196 },
    ],
});
