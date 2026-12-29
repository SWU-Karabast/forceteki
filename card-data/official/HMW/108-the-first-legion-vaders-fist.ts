// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e090d0b2649f5273
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8227671129',
    title: 'The First Legion',
    subtitle: 'Vader\'s Fist',
    translatedTitles: { de: 'Die Erste Legion', es: 'La Primera Legión', fr: 'La Première Légion', it: 'Prima Legione' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 5,
    hp: 5,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'trooper'],
    keywords: [],
    text: 'On Attack: Name a trait. Enemy cards, including those not in play, lose that trait for this phase.',
    printings: [
        { set: 'HMW', number: 108 },
    ],
});
