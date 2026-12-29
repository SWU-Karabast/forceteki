// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 490c8c6ad96f6ea5
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7578472075',
    title: 'Let the Wookiee Win',
    translatedTitles: { de: 'Lass den Wookiee gewinnen', es: 'Deja ganar al wookiee', fr: 'Laisse Gagner le Wookie', it: 'Fai Vincere il Wookiee' },
    type: 'event',
    cost: 2,
    aspects: ['cunning', 'heroism'],
    traits: ['trick'],
    keywords: [],
    text: 'An opponent chooses one:\nYou ready up to 6 resources.\nYou ready a friendly unit. If it\'s a Wookiee unit, attack with it. It gets +2/+0 for this attack.',
    printings: [
        { set: 'SHD', number: 205 },
    ],
});
