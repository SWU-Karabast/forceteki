// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a44f19c647510a0d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4883890091',
    title: 'Doctor Aphra',
    subtitle: 'Digging For Answers',
    translatedTitles: { de: 'Doktor Aphra', es: 'Doctora Aphra', fr: 'Docteur Aphra', it: 'Dottoressa Aphra' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['underworld'],
    keywords: [],
    text: 'On Attack: Discard 3 cards from your deck. You may return an Underworld card discarded this way to your hand.',
    printings: [
        { set: 'LAW', number: 194 },
    ],
});
