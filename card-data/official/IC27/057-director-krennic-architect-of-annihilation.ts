// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 01d0c1c3d113cadb
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3516825740',
    title: 'Director Krennic',
    subtitle: 'Architect of Annihilation',
    translatedTitles: { de: 'Direktor Krennic', fr: 'Directeur Krennic', it: 'Direttore Krennic' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 0,
    hp: 4,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: [],
    text: 'Action [Exhaust]: Play a unit that costs 7 or more from your hand. It costs 2 resources less.',
    printings: [
        { set: 'IC27', number: 57 },
    ],
});
