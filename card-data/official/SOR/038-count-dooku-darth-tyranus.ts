// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2ca23682b16e09df
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9624333142',
    title: 'Count Dooku',
    subtitle: 'Darth Tyranus',
    translatedTitles: { es: 'Conde Dooku', fr: 'Comte Dooku', it: 'Conte Dooku' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 5,
    hp: 4,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['force', 'separatist', 'sith'],
    keywords: ['shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to him.)\nWhen Played: You may defeat a unit with 4 or less remaining HP.',
    printings: [
        { set: 'SOR', number: 38 },
    ],
});
