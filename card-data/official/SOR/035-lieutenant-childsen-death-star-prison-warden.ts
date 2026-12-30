// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b74c43b186e95013
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2855740390',
    title: 'Lieutenant Childsen',
    subtitle: 'Death Star Prison Warden',
    type: 'unit',
    unique: true,
    cost: 4,
    power: 2,
    hp: 2,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nWhen Played: Reveal up to 4 Vigilance cards from your hand. For each card revealed this way, give an Experience token to this unit.',
    printings: [
        { set: 'SOR', number: 35 },
    ],
});
