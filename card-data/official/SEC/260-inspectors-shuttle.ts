// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 08f2f711ccd8255e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3789032775',
    title: 'Inspector\'s Shuttle',
    translatedTitles: { de: 'Fähre des Inspektors', es: 'Lanzadera de inspector', fr: 'Navette de l\'Inspecteur', it: 'Navetta dell\'Ispettore' },
    type: 'unit',
    cost: 2,
    power: 1,
    hp: 3,
    arena: 'space',
    aspects: [],
    traits: ['republic', 'transport', 'vehicle'],
    keywords: [],
    text: 'When Played: Name a card, then an opponent reveals their hand. For each card with that name in their hand, give an Experience token to this unit.',
    printings: [
        { set: 'SEC', number: 260 },
    ],
});
