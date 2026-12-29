// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ffecf826bbc75520
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0073206444',
    title: 'Command',
    translatedTitles: { de: 'Kommandieren', es: 'Mando', fr: 'Commandement', it: 'Autorità' },
    type: 'event',
    cost: 4,
    aspects: ['command'],
    traits: ['innate'],
    keywords: [],
    text: 'Choose two, in any order:\nGive 2 Experience tokens to a unit.\nA friendly unit deals damage equal to its power to a non-Cunning enemy unit.\nResource this event.\nReturn a unit from your discard pile to your hand.',
    printings: [
        { set: 'SOR', number: 107 },
    ],
});
