// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 41e57d0aa877cc1d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8375600168',
    title: 'Nightsister Prodigy',
    translatedTitles: { de: 'Talentierte Schwester der Nacht', es: 'Prodigio de las hermanas nocturnas', fr: 'Sœur de la Nuit Prodige', it: 'Sorella della Notte Prodigio' },
    type: 'unit',
    cost: 4,
    power: 5,
    hp: 3,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['force', 'night'],
    keywords: ['hidden', 'overwhelm'],
    text: 'Hidden (This unit can\'t be attacked if it was played this phase.)\nOverwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'HMW', number: 183 },
    ],
});
