// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 96db540f23ee9dab
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3426175825',
    title: 'Issue a Command',
    type: 'event',
    cost: 4,
    aspects: ['command', 'command'],
    traits: ['plan'],
    keywords: [],
    text: 'Reveal the top card of your deck. If it\'s a unit, draw it.\nGive an Experience token to a friendly unit.\nResource this event.',
    printings: [
        { set: 'IC27', number: 87 },
    ],
});
