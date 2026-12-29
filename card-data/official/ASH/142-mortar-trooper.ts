// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 00cf6b1d0eb53d36
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0538012086',
    title: 'Mortar Trooper',
    translatedTitles: { de: 'Mörser-Truppler', es: 'Soldado con mortero', fr: 'Soldat avec Mortier', it: 'Soldato Mortaista' },
    type: 'unit',
    cost: 2,
    power: 1,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['imperial', 'trooper'],
    keywords: [],
    text: 'Action [Exhaust]: Deal 1 damage to each of up to 3 ground units.',
    printings: [
        { set: 'ASH', number: 142 },
    ],
});
