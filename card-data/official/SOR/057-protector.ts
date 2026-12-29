// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: dce7dabaf7b45fc8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4550121827',
    title: 'Protector',
    translatedTitles: { de: 'Beschützerinstinkt', es: 'Actitud protectora', fr: 'Protecteur', it: 'Protettore' },
    type: 'upgrade',
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['vigilance'],
    traits: ['innate'],
    keywords: ['sentinel'],
    text: 'Attached unit gains Sentinel. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SOR', number: 57 },
    ],
});
