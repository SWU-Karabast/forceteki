// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0a0621ea62250148
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0797474670',
    title: 'Deployed Droideka',
    translatedTitles: { de: 'Droideka im Einsatz', es: 'Droideka desplegado', fr: 'Droïdeka Déployé', it: 'Droideka Schierato' },
    type: 'unit',
    cost: 4,
    power: 4,
    hp: 3,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['droid', 'separatist'],
    keywords: ['ambush'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nWhen Played: You may pay 2 resources. If you do, give an Experience token and a Shield token to this unit.',
    printings: [
        { set: 'TS26', number: 77 },
    ],
});
