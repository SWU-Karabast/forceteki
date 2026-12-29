// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f728dcae3b30a5d6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1477806735',
    title: 'Wookiee Warrior',
    translatedTitles: { de: 'Wookiee-Krieger', es: 'Guerrero wookiee', fr: 'Guerrier Wookie', it: 'Guerriero Wookiee' },
    type: 'unit',
    cost: 4,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['wookiee'],
    keywords: ['grit'],
    text: 'Grit (This unit gets +1/+0 for each damage on it.)\nWhen Played: If you control another Wookiee unit, draw a card.',
    printings: [
        { set: 'SHD', number: 249 },
    ],
});
