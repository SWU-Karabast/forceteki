// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9238d3835d8d2989
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1389085256',
    title: 'Lethal Crackdown',
    translatedTitles: { de: 'Brutales Durchgreifen', es: 'Redada letal', fr: 'Répression Meurtrière', it: 'Repressione Letale' },
    type: 'event',
    cost: 4,
    aspects: ['vigilance', 'villainy'],
    traits: ['tactic'],
    keywords: [],
    text: 'Defeat a non-leader unit. Deal damage to your base equal to that unit\'s power.',
    printings: [
        { set: 'TWI', number: 41 },
        { set: 'IC27', number: 30 },
    ],
});
