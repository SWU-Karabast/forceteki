// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 419829a9954d2927
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6269526870',
    title: 'Han\'s Golden Dice',
    translatedTitles: { de: 'Han Solos goldene Würfel', es: 'Dados dorados de Han', fr: 'Dés Dorés de Han', it: 'Dadi Dorati di Han' },
    type: 'upgrade',
    unique: true,
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['cunning', 'heroism'],
    traits: ['item'],
    keywords: [],
    text: 'Attached unit gains: “On Attack: Discard a card from your deck. If its cost is odd, create a Credit token.”',
    printings: [
        { set: 'LAW', number: 225 },
    ],
});
