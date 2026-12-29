// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5a444d04e53a8b3c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0080292869',
    title: 'Nothing Left to Fear',
    translatedTitles: { de: 'Weil ich nun nichts mehr fürchten muss', es: 'No queda nada que temer', fr: 'Plus Aucune Raison d\'Avoir Peur', it: 'Niente da Temere' },
    type: 'event',
    cost: 5,
    aspects: ['command', 'vigilance'],
    traits: ['innate'],
    keywords: [],
    text: 'Choose a friendly unit and give it +2/+2 for this phase. Then, you may defeat a non-leader unit with power equal to or less than the chosen unit.',
    printings: [
        { set: 'LAW', number: 41 },
    ],
});
