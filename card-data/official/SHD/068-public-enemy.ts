// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 87cbc5c3819eae5e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1780014071',
    title: 'Public Enemy',
    translatedTitles: { de: 'Staatsfeind', es: 'Enemigo público', fr: 'Ennemi Public', it: 'Nemico Pubblico' },
    type: 'upgrade',
    cost: 0,
    power: 0,
    hp: 0,
    aspects: ['vigilance'],
    traits: ['bounty', 'condition'],
    keywords: ['bounty'],
    text: 'Attached unit gains: “Bounty — Give a Shield token to a unit.” (When this unit is defeated or captured, its opponent collects its bounty.)',
    printings: [
        { set: 'SHD', number: 68 },
    ],
});
