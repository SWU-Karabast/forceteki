// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8d121c3e8a3d8b44
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8854921497',
    title: 'Corrupt Politician',
    translatedTitles: { de: 'Korrupter Politiker', es: 'Político corrupto', fr: 'Politicien Corrompu', it: 'Politico Corrotto' },
    type: 'unit',
    cost: 1,
    power: 2,
    hp: 2,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['official', 'republic'],
    keywords: ['sentinel'],
    text: 'While you control more units than an opponent, this unit gains Sentinel.',
    printings: [
        { set: 'SEC', number: 79 },
    ],
});
