// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 878f263401f17375
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4341703515',
    title: 'Supercommando Squad',
    translatedTitles: { de: 'Superkommando-Trupp', es: 'Escuadra de supercomando', fr: 'Escouade de Super Commandos', it: 'Squadra di Supercommando' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'mandalorian', 'trooper'],
    keywords: ['sentinel', 'shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to it.)\nWhile this unit is upgraded, it gains Sentinel. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SHD', number: 34 },
    ],
});
