// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 24da109a2ac88c61
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0038286155',
    title: 'Chancellor Palpatine',
    subtitle: 'Wartime Chancellor',
    translatedTitles: { de: 'Kanzler Palpatine', es: 'Canciller Palpatine', fr: 'Chancelier Palpatine', it: 'Cancelliere Palpatine' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 2,
    hp: 6,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['official', 'republic'],
    keywords: [],
    text: 'Each token unit you create enters play ready.\nOn Attack: If a unit left play this phase, create a Clone Trooper token.',
    printings: [
        { set: 'TWI', number: 203 },
    ],
});
