// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f7ff0fe6e92c43f7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3088628219',
    title: 'Take Cover',
    translatedTitles: { de: 'Geht in Deckung', es: 'Ponerse a cubierto', fr: 'Se Mettre à Couvert', it: 'Trovare una Copertura' },
    type: 'event',
    cost: 3,
    aspects: ['vigilance'],
    traits: ['tactic'],
    keywords: [],
    text: 'This event costs 1 resource less to play for each friendly leader unit.\nHeal up to 3 damage from a unit and give a Shield token to it.',
    printings: [
        { set: 'TS26', number: 47 },
    ],
});
