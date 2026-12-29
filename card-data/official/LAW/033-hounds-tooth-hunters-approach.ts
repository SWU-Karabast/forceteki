// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8f0960f0a4ca34f8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8331101999',
    title: 'Hound\'s Tooth',
    subtitle: 'Hunters\' Approach',
    translatedTitles: { es: 'Diente de Perro' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 4,
    hp: 8,
    arena: 'space',
    aspects: ['command', 'vigilance', 'villainy'],
    traits: ['transport', 'underworld', 'vehicle'],
    keywords: [],
    text: 'When Attack Ends: If this unit survived, you may defeat a unit with less power than this unit.',
    printings: [
        { set: 'LAW', number: 33 },
    ],
});
