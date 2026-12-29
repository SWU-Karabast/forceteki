// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d09876ffd1aa649a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6702516903',
    title: 'AAT Incinerator',
    translatedTitles: { de: 'Flammenwerfer-AAT', es: 'AAT incinerador', fr: 'CAB Incinérateur', it: 'AAT Inceneritore' },
    type: 'unit',
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['imperial', 'tank', 'vehicle'],
    keywords: [],
    text: 'When Played: Deal 1 damage to each of up to 4 other ground units. If no friendly units were damaged by this ability, deal 2 damage to your base.',
    printings: [
        { set: 'SEC', number: 169 },
    ],
});
