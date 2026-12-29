// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 61d67fdd052fe5f3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4935319539',
    title: 'Krayt Dragon',
    translatedTitles: { de: 'Krayt-Drache', es: 'Dragón krayt', fr: 'Dragon Krayt', it: 'Drago Krayt' },
    type: 'unit',
    cost: 9,
    power: 10,
    hp: 10,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['creature'],
    keywords: ['overwhelm'],
    text: 'Overwhelm\nWhen an opponent plays a card: You may deal damage equal to that card\'s cost to their base or a ground unit they control.',
    printings: [
        { set: 'SHD', number: 172 },
    ],
});
