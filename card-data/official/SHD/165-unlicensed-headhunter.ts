// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ce80350a730753a8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2965702252',
    title: 'Unlicensed Headhunter',
    translatedTitles: { de: 'Kopfjäger ohne Lizenz', es: 'Cazacabezas sin licencia', fr: 'Chasseur de Têtes sans Licence', it: 'Headhunter Illecito' },
    type: 'unit',
    cost: 2,
    power: 3,
    hp: 2,
    arena: 'space',
    aspects: ['aggression'],
    traits: ['fighter', 'underworld', 'vehicle'],
    keywords: ['bounty', 'saboteur'],
    text: 'Saboteur\nWhile this unit is exhausted, it gains: “Bounty — Heal 5 damage from your base.” (When this unit is defeated or captured, your opponent collects its bounty.)',
    printings: [
        { set: 'SHD', number: 165 },
    ],
});
