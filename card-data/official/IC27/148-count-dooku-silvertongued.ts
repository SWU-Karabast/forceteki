// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a01bd1e4d0271e75
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5815548376',
    title: 'Count Dooku',
    subtitle: 'Silver-Tongued',
    translatedTitles: { es: 'Conde Dooku', fr: 'Comte Dooku', it: 'Conte Dooku' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 8,
    hp: 7,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['force', 'official', 'separatist', 'sith'],
    keywords: [],
    text: 'Each opponent can\'t ready more than 1 ground unit and 1 space unit during the regroup phase.\nWhen Played: You may exhaust a unit.',
    printings: [
        { set: 'IC27', number: 148 },
    ],
});
