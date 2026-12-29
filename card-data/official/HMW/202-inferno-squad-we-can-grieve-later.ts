// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 29299213fd2d16fb
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9241047444',
    title: 'Inferno Squad',
    subtitle: 'We Can Grieve Later',
    translatedTitles: { de: 'Inferno-Trupp', es: 'Escuadrón Infernal', fr: 'Escouade Inferno', it: 'Squadra Inferno' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['imperial', 'trooper'],
    keywords: [],
    text: 'When Played/When Defeated: You may deal 1 damage to a unit and give a Weakness token to it.',
    printings: [
        { set: 'HMW', number: 202 },
    ],
});
