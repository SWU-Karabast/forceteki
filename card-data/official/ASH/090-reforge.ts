// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 723eed4236a1a3a0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5423601343',
    title: 'Reforge',
    translatedTitles: { de: 'Neu schmieden', es: 'Forjar de nuevo', fr: 'Reforger', it: 'Riforgiare' },
    type: 'event',
    cost: 2,
    aspects: ['vigilance'],
    traits: ['supply'],
    keywords: [],
    text: 'Defeat an upgrade on a friendly unit. If you do, search the top 8 cards of your deck for an upgrade that can attach to that unit, reveal it, and play it on that unit. It costs 4 resources less.',
    printings: [
        { set: 'ASH', number: 90 },
    ],
});
