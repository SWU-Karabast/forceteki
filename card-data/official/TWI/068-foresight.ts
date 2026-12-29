// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: bc4d7382543b935b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3962135775',
    title: 'Foresight',
    translatedTitles: { de: 'Seherblick', es: 'Premonición', fr: 'Clairvoyance', it: 'Preveggenza' },
    type: 'upgrade',
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['vigilance'],
    traits: ['learned'],
    keywords: [],
    text: 'Attached unit gains: “When the regroup phase starts (before drawing cards): Name a card, then look at the top card of your deck. If it\'s the named card, you may reveal and draw it.”',
    printings: [
        { set: 'TWI', number: 68 },
    ],
});
