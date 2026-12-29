// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 217c83d7a183c62c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6339984693',
    title: 'Trexler Armored Marauder',
    translatedTitles: { de: 'Trexler-Marodeur', es: 'Merodeador blindado Trexler', fr: 'Maraudeur Trexler Blindé', it: 'Trexler Marauder Corazzata' },
    type: 'unit',
    cost: 6,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['imperial', 'tank', 'vehicle'],
    keywords: ['grit'],
    text: 'Grit (This unit gets +1/+0 for each damage on it.)\nWhen Played: You may give a Shield token to a unit that costs 3 or less.',
    printings: [
        { set: 'ASH', number: 82 },
    ],
});
