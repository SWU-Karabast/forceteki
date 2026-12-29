// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fd7022487ae656bb
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4619930426',
    title: 'First Legion Snowtrooper',
    translatedTitles: { de: 'Schneetruppler der Ersten Legion', es: 'Soldado de las nieves de la Primera Legión', fr: 'Snowtrooper de la Première Légion', it: 'Assaltatore da Neve della Prima Legione' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['imperial', 'trooper'],
    keywords: ['overwhelm'],
    text: 'While attacking a damaged unit, this unit gets +2/+0 and gains Overwhelm. (Deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'SOR', number: 130 },
    ],
});
