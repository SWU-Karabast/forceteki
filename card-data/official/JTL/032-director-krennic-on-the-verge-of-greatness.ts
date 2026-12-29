// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f27da8cb7e7cb897
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6311662442',
    title: 'Director Krennic',
    subtitle: 'On the Verge of Greatness',
    translatedTitles: { de: 'Direktor Krennic', fr: 'Directeur Krennic', it: 'Direttore Krennic' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 2,
    hp: 2,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: ['shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to him.)\nThe first unit you play each round that has a "When Defeated" ability costs 1 resource less.',
    printings: [
        { set: 'JTL', number: 32 },
    ],
});
