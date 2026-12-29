// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8d01c34459c34b6c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2346145249',
    title: 'Choose Sides',
    translatedTitles: { de: 'Seitenwechsel', es: 'Elegir bando', fr: 'Choisir un Camp', it: 'Da Che Parte Stare' },
    type: 'event',
    cost: 7,
    aspects: ['command'],
    traits: ['plan'],
    keywords: [],
    text: 'Choose a friendly non-leader unit and an enemy non-leader unit. Exchange control of those units.',
    printings: [
        { set: 'SHD', number: 132 },
    ],
});
