// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8eb22bf2f3106588
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1900571801',
    title: 'Overwhelming Barrage',
    translatedTitles: { de: 'Überwältigendes Kreuzfeuer', es: 'Descarga masiva', fr: 'Barrage Dévastateur', it: 'Sbarramento Soverchiante' },
    type: 'event',
    cost: 5,
    aspects: ['command', 'villainy'],
    traits: ['tactic'],
    keywords: [],
    text: 'Give a friendly unit +2/+2 for this phase. Then, it deals damage equal to its power divided as you choose among any number of other units.',
    printings: [
        { set: 'SOR', number: 92 },
    ],
});
