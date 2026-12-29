// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e1946a39a48d5d78
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6543905001',
    title: 'New Tactics',
    translatedTitles: { de: 'Neue Taktiken', es: 'Nuevas tácticas', fr: 'Nouvelles Tactiques', it: 'Nuove Tattiche' },
    type: 'event',
    cost: 5,
    aspects: ['cunning', 'heroism'],
    traits: ['learned', 'tactic'],
    keywords: [],
    text: 'Choose a non-leader unit. Its owner puts it on the top or bottom of their deck. (It isn\'t defeated.)',
    printings: [
        { set: 'HMW', number: 218 },
    ],
});
