// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: bb602dbc2c62a8c3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4576623485',
    title: 'Thermal Detonator',
    translatedTitles: { de: 'Thermaldetonator', es: 'Detonador térmico', fr: 'Détonateur Thermique', it: 'Detonatore Termico' },
    type: 'upgrade',
    cost: 3,
    power: 0,
    hp: 0,
    aspects: ['aggression'],
    traits: ['item', 'weapon'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\nAttached unit gains: “When Defeated: If this unit was ready, deal 2 damage to each enemy ground unit.”',
    printings: [
        { set: 'LAW', number: 201 },
    ],
});
