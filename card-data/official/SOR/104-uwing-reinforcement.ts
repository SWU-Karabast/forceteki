// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1c68242f7aedda0b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8968669390',
    title: 'U-Wing Reinforcement',
    translatedTitles: { de: 'U-Flügler-Verstärkung', es: 'Ala-U de refuerzo', fr: 'Renfort de U-Wings', it: 'Rinforzi dell\'Ala-U' },
    type: 'event',
    cost: 7,
    aspects: ['command', 'heroism'],
    traits: ['supply'],
    keywords: [],
    text: 'Search the top 10 cards of your deck for up to 3 units with combined cost 7 or less and play each of them for free. (Put the other cards on the bottom of your deck in a random order.)',
    printings: [
        { set: 'SOR', number: 104 },
    ],
});
