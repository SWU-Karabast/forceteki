// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 51d48f419b96320a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4332645242',
    title: 'Corporate Defense Shuttle',
    translatedTitles: { de: 'Verteidigungsfähre der Konzerne', es: 'Lanzadera de defensa corporativa', fr: 'Navette de Défense Corporatiste', it: 'Navetta Difensiva Corporativa' },
    type: 'unit',
    cost: 2,
    power: 3,
    hp: 5,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['separatist', 'transport', 'vehicle'],
    keywords: [],
    text: 'This unit can\'t attack.',
    printings: [
        { set: 'JTL', number: 59 },
    ],
});
