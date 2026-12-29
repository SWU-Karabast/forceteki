// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 84067e087d8c79f7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3789633661',
    title: 'Cunning',
    translatedTitles: { de: 'Gerissen', es: 'Astucia', fr: 'Rusé', it: 'Astuzia' },
    type: 'event',
    cost: 4,
    aspects: ['cunning'],
    traits: ['innate'],
    keywords: [],
    text: 'Choose two, in any order:\nReturn a non-leader unit with 4 or less power to its owner\'s hand.\nGive a unit +4/+0 for this phase.\nExhaust up to 2 units.\nAn opponent discards a random card from their hand.',
    printings: [
        { set: 'SOR', number: 203 },
    ],
});
