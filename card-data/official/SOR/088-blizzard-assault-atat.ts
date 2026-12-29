// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 05a51128cb80a0fd
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3830969722',
    title: 'Blizzard Assault AT-AT',
    translatedTitles: { de: 'AT-AT des Blizzard-Stoßtrupps', es: 'AT-AT de la Fuerza Ventisca', fr: 'TB-TT d\'Assaut Blizzard', it: 'AT-AT d\'Assalto Blizzard' },
    type: 'unit',
    cost: 8,
    power: 9,
    hp: 9,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'vehicle', 'walker'],
    keywords: [],
    text: 'While attacking, this unit may deal its excess damage to an enemy ground unit.',
    printings: [
        { set: 'SOR', number: 88 },
    ],
});
