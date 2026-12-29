// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8fee61c22572357e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0188366437',
    title: 'The Blade Wing',
    subtitle: 'The Secret of Shantipole',
    translatedTitles: { de: 'Der Blatt-Flügler', es: 'El Ala Bisel', fr: 'Le Blade Wing', it: 'Ala-Blade' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 3,
    hp: 3,
    arena: 'space',
    aspects: ['cunning'],
    traits: ['fighter', 'rebel', 'vehicle'],
    keywords: [],
    text: 'When Played: You may return a non-leader unit to its owner\'s hand.',
    printings: [
        { set: 'LAW', number: 241 },
    ],
});
