// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: cee12597c315203b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6861397107',
    title: 'First Order Stormtrooper',
    translatedTitles: { de: 'Sturmtruppler der Ersten Ordnung', es: 'Soldado de asalto de la Primera Orden', fr: 'Stormtrooper du Premier Ordre', it: 'Assaltatore del Primo Ordine' },
    type: 'unit',
    cost: 1,
    power: 2,
    hp: 1,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['first order', 'trooper'],
    keywords: [],
    text: 'On Attack/When Defeated: Deal 1 indirect damage to a player. (They assign 1 unpreventable damage among their base and units.)',
    printings: [
        { set: 'JTL', number: 132 },
    ],
});
