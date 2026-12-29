// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 54c391195b876ada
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
    text: 'Sentinel (Units in this arena can\'t attack your non-Sentinel units or your base.)\n\nWhen Played: Reveal up to 4 [Vigilance] cards from your hand. For each card revealed this way, give an Experience token to this unit.',
    printings: [
        { set: 'SOR', number: 35 },
    ],
});
