// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 99926654545c40f0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9129123892',
    title: 'Wookiee Chieftain',
    translatedTitles: { de: 'Wookiee-Häuptling', es: 'Jefe tribal wookiee', fr: 'Chef Wookie', it: 'Capotribù Wookiee' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['wookiee'],
    keywords: ['grit'],
    text: 'Grit (This unit gets +1/+0 for each damage on it.)',
    printings: [
        { set: 'ASH', number: 175 },
    ],
});
