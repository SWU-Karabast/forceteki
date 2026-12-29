// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e74a4cd614d7938a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7753920715',
    title: 'Remnant Trooper Corps',
    translatedTitles: { de: 'Trupplerkorps der Reste des Imperiums', es: 'Brigada de soldados del Remanente', fr: 'Corps Subsistant de Stormtroopers', it: 'Corpo Militare dei Resti Imperiali' },
    type: 'unit',
    cost: 5,
    power: 6,
    hp: 5,
    arena: 'ground',
    aspects: ['villainy'],
    traits: ['imperial', 'trooper'],
    keywords: ['hidden'],
    text: 'Hidden (This unit can\'t be attacked if it was played this phase.)',
    printings: [
        { set: 'ASH', number: 244 },
    ],
});
