// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1f716f0c5cb589ac
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0706465142',
    title: 'Reveal Intentions',
    translatedTitles: { de: 'Mit offenen Karten spielen', es: 'Revelar intenciones', fr: 'Révéler ses Intentions', it: 'Rivelare le Intenzioni' },
    type: 'event',
    cost: 1,
    aspects: ['cunning'],
    traits: ['gambit'],
    keywords: [],
    text: 'Each player reveals their hand.\nIn player order, each player discards a card from the hand of the player to their right. Then, each player draws a card.',
    printings: [
        { set: 'TS26', number: 80 },
    ],
});
