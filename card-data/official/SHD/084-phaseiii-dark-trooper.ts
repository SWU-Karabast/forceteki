// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: bfe1b575bbcbf323
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4843225228',
    title: 'Phase-III Dark Trooper',
    translatedTitles: { de: 'Phase-III-Dunkeltruppler', es: 'Soldado oscuro de fase III', fr: 'Dark Trooper de Phase III', it: 'Soldato Oscuro della Fase III' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['droid', 'imperial', 'trooper'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nWhen Attack or Defense Ends: If combat damage was dealt to this unit, give an Experience token to it. (It must survive the damage.)',
    printings: [
        { set: 'SHD', number: 84 },
    ],
});
