// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ce4bbe8407ef52b8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6458912354',
    title: 'Death Trooper',
    translatedTitles: { de: 'Todestruppler', es: 'Soldado de la muerte', it: 'Assaltatore della Morte' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'trooper'],
    keywords: [],
    text: 'When Played: Deal 2 damage to a friendly ground unit and 2 damage to an enemy ground unit.',
    printings: [
        { set: 'SOR', number: 33 },
        { set: 'SHD', number: 30 },
        { set: 'SEC', number: 30 },
        { set: 'IC27', number: 17 },
    ],
});
