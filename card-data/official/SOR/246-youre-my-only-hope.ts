// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 45390459666b4457
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3509161777',
    title: 'You\'re My Only Hope',
    translatedTitles: { de: 'Ihr seid meine letzte Hoffnung', es: 'Eres mi única esperanza', fr: 'Vous Êtes Mon Seul Espoir', it: 'Sei la Mia Unica Speranza' },
    type: 'event',
    cost: 3,
    aspects: ['heroism'],
    traits: ['gambit'],
    keywords: [],
    text: 'Look at the top card of your deck. You may play it. It costs 5 resources less. If your base has 5 or less remaining HP, you may play it for free instead.',
    printings: [
        { set: 'SOR', number: 246 },
        { set: 'IC27', number: 194 },
    ],
});
