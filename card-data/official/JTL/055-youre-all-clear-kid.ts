// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: adf9ed2e5446f980
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5834478243',
    title: 'You\'re All Clear, Kid',
    translatedTitles: { de: 'Lass uns das Ding in die Luft jagen', es: 'Ya estás libre, niño', fr: 'La Route est Dégagée P\'tit Gars', it: 'Non Hai Nessuno Dietro Ora!' },
    type: 'event',
    cost: 2,
    aspects: ['heroism', 'vigilance'],
    traits: ['gambit'],
    keywords: [],
    text: 'Defeat an enemy space unit with 3 or less remaining HP. If you do and an opponent controls no space units, you may give an Experience token to a unit.',
    printings: [
        { set: 'JTL', number: 55 },
    ],
});
