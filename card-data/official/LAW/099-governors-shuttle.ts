// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e4586a0ca4f663ac
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2268751344',
    title: 'Governor\'s Shuttle',
    translatedTitles: { de: 'Gouverneursfähre', es: 'Lanzadera de gobernador', fr: 'Navette du Gouverneur', it: 'Navetta della Governatrice' },
    type: 'unit',
    cost: 5,
    power: 2,
    hp: 4,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'transport', 'vehicle'],
    keywords: [],
    text: 'When Played: Each player chooses a unit they control. Defeat those units.',
    printings: [
        { set: 'LAW', number: 99 },
    ],
});
