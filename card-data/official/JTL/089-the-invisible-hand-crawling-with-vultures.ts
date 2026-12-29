// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f6c9043d8ec760fb
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7138400365',
    title: 'The Invisible Hand',
    subtitle: 'Crawling With Vultures',
    translatedTitles: { de: 'Unsichtbare Hand', es: 'Mano Invisible', fr: 'La Main Invisible', it: 'Invisible Hand' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 6,
    hp: 6,
    arena: 'space',
    aspects: ['command', 'villainy'],
    traits: ['capital ship', 'separatist', 'vehicle'],
    keywords: [],
    text: 'When Played: You may search the top 8 cards of your deck for a Droid unit, reveal it, and draw it. If it costs 2 or less, you may play it for free. (Put the other cards on the bottom of your deck in a random order.)\nWhen Attack Ends: If this unit survived, you may use its printed "When Played" ability.',
    printings: [
        { set: 'JTL', number: 89 },
    ],
});
