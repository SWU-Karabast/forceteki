// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6b9b1397e99c9b78
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2202839291',
    title: 'Don\'t Get Cocky',
    translatedTitles: { de: 'Werd nicht übermütig', es: 'No te pongas nervioso', fr: 'Attrape pas la Grosse Tête', it: 'Non Ti Montare la Testa' },
    type: 'event',
    cost: 4,
    aspects: ['cunning'],
    traits: ['gambit'],
    keywords: [],
    text: 'Choose a unit. One at a time, reveal cards from your deck until you choose to stop or have revealed 7 cards. If the combined cost of the revealed cards is 7 or less, deal that much damage to the chosen unit. Put the revealed cards on the bottom of your deck in a random order.',
    printings: [
        { set: 'SOR', number: 223 },
    ],
});
