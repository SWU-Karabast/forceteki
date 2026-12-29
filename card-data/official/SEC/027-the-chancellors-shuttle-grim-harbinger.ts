// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8fc57b72c0f6dfe8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3052170248',
    title: 'The Chancellor\'s Shuttle',
    subtitle: 'Grim Harbinger',
    translatedTitles: { de: 'Shuttle des Kanzlers', es: 'Lanzadera del canciller', fr: 'La Navette du Chancelier', it: 'Navetta del Cancelliere' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 1,
    hp: 3,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['republic', 'transport', 'vehicle'],
    keywords: ['restore'],
    text: 'Restore 1\nWhen Defeated: If you control Chancellor Palpatine (as a leader or unit), you may give an Experience token to a unit.',
    printings: [
        { set: 'SEC', number: 27 },
    ],
});
