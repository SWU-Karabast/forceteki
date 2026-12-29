// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d405f9fa731c640e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5035052619',
    title: 'Jabba the Hutt',
    subtitle: 'Cunning Daimyo',
    translatedTitles: { de: 'Jabba der Hutte', es: 'Jabba el Hutt', fr: 'Jabba le Hutt' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 2,
    hp: 8,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['hutt', 'underworld'],
    keywords: [],
    text: 'Each TRICK event you play costs 1 resource less.\nWhen Played: Search the top 8 cards of your deck for a TRICK event, reveal it, and draw it. (Put the other cards on the bottom of your deck in a random order.)',
    printings: [
        { set: 'SOR', number: 181 },
    ],
});
