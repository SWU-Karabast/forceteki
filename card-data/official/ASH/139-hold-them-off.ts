// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4f6e50570407ec07
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0912750156',
    title: 'Hold Them Off',
    translatedTitles: { de: 'Haltet sie auf', es: 'Mantenerlos a raya', fr: 'Retenez-les', it: 'Trattenere il Nemico' },
    type: 'event',
    cost: 4,
    aspects: ['command'],
    traits: ['tactic'],
    keywords: [],
    text: 'Choose a friendly unit. That unit deals damage equal to its power divided as you choose among any number of units in its arena.',
    printings: [
        { set: 'ASH', number: 139 },
    ],
});
