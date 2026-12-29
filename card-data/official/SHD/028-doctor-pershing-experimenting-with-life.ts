// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f8ccc9de693c1439
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6722700037',
    title: 'Doctor Pershing',
    subtitle: 'Experimenting With Life',
    translatedTitles: { de: 'Doktor Pershing', fr: 'Docteur Pershing', it: 'Dottor Pershing' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 0,
    hp: 5,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial'],
    keywords: [],
    text: 'Action [Exhaust, deal 1 damage to a friendly unit]: Draw a card.',
    printings: [
        { set: 'SHD', number: 28 },
    ],
});
