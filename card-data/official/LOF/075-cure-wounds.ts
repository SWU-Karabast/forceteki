// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: be92d522eb918492
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3853063436',
    title: 'Cure Wounds',
    translatedTitles: { de: 'Wunden kurieren', es: 'Curación de heridas', fr: 'Soigner les Blessures', it: 'Curare le Ferite' },
    type: 'event',
    cost: 1,
    aspects: ['vigilance'],
    traits: ['force'],
    keywords: [],
    text: 'Use the Force (lose your Force token). If you do, heal 6 damage from a unit.',
    printings: [
        { set: 'LOF', number: 75 },
    ],
});
