// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 60c4fb97f0ceee69
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9796715682',
    title: 'Exegol Patroller',
    translatedTitles: { de: 'Exegol-Patrouille', es: 'Patrulla de Exegol', fr: 'Patrouilleur d\'Exegol', it: 'Pattugliatore di Exegol' },
    type: 'unit',
    cost: 2,
    power: 3,
    hp: 1,
    arena: 'space',
    aspects: ['command', 'villainy'],
    traits: ['fighter', 'first order', 'sith', 'vehicle'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'LOF', number: 80 },
        { set: 'IC27', number: 59 },
    ],
});
