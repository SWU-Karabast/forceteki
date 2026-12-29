// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3b55e02430715128
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5516959671',
    title: 'Admiral Motti',
    subtitle: 'Conan in Command',
    translatedTitles: { es: 'Almirante Motti', fr: 'Amiral Motti', it: 'Ammiraglio Motti' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 2,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: ['hidden'],
    text: 'Hidden (This unit can\'t be attacked if he was played this phase.)\nOn Attack: Give an Experience token to each other friendly Imperial unit.',
    printings: [
        { set: 'IC27', number: 62 },
    ],
});
