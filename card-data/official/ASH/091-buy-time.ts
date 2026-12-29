// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5c873f5dd5ea0283
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6201936455',
    title: 'Buy Time',
    translatedTitles: { de: 'Zeit gewinnen', es: 'Ganar tiempo', fr: 'Gagner du Temps', it: 'Guadagnare Tempo' },
    type: 'event',
    cost: 3,
    aspects: ['vigilance'],
    traits: ['tactic'],
    keywords: ['sentinel'],
    text: 'Create a Mandalorian token and give it Sentinel for this phase. (Enemy units in its arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'ASH', number: 91 },
    ],
});
