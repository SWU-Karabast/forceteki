// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ecfb3e86eae09b4c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0807120264',
    title: 'Death Mark',
    translatedTitles: { de: 'Auf der Abschussliste', es: 'Amenazado de muerte', fr: 'Marqué à Mort', it: 'Marchio di Morte' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['aggression'],
    traits: ['bounty', 'condition'],
    keywords: ['bounty'],
    text: 'Attached unit gains: “Bounty — Draw 2 cards.” (When this unit is defeated or captured, its opponent collects its bounty.)',
    printings: [
        { set: 'SHD', number: 176 },
    ],
});
