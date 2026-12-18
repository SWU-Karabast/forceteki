// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 740a67a7060a09be
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8009713136',
    title: 'C-3PO',
    subtitle: 'Protocol Droid',
    type: 'unit',
    unique: true,
    cost: 2,
    power: 1,
    hp: 4,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['droid', 'rebel'],
    keywords: [],
    text: 'When Played/On Attack: Choose a number, then look at the top card of your deck. If its cost is the chosen number, you may reveal and draw it. (Otherwise, leave it on top of your deck.)',
    printings: [
        { set: 'SOR', number: 238 },
        { set: 'IC27', number: 188 },
    ],
});
