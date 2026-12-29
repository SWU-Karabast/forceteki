// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fab741f1d3ef1141
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8506660490',
    title: 'Darth Vader',
    subtitle: 'Commanding the First Legion',
    translatedTitles: { fr: 'Dark Vador' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 5,
    hp: 7,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['force', 'imperial', 'sith'],
    keywords: ['ambush'],
    text: 'Ambush\nWhen Played: Search the top 10 cards of your deck for any number of Villainy units with combined cost 3 or less and play each of them for free.',
    printings: [
        { set: 'SOR', number: 87 },
    ],
});
