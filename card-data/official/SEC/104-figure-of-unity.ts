// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8c19fba69634ad31
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8467899467',
    title: 'Figure of Unity',
    translatedTitles: { de: 'Symbol der Einheit', es: 'Figura de unidad', fr: 'Symbole d\'Unité', it: 'Simbolo di Unità' },
    type: 'upgrade',
    unique: true,
    cost: 3,
    power: 0,
    hp: 0,
    aspects: ['command', 'heroism'],
    traits: ['innate'],
    keywords: ['overwhelm', 'raid', 'restore'],
    text: 'Attach to a Cunning unit.\nAttached unit gains: “While this unit is ready, each other friendly unit gains Overwhelm, Raid 1, and Restore 1.”',
    printings: [
        { set: 'SEC', number: 104 },
    ],
});
