// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8c148a2c8afe9ddb
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3612941171',
    title: 'Sandtrooper Cavalry',
    translatedTitles: { de: 'Sandtruppen-Kavallerie', es: 'Caballería de soldados de las arenas', fr: 'Cavalier Sandtrooper', it: 'Cavalleria dei Soldati del Deserto' },
    type: 'unit',
    cost: 4,
    power: 2,
    hp: 6,
    arena: 'ground',
    aspects: ['villainy'],
    traits: ['creature', 'imperial', 'trooper'],
    keywords: ['grit'],
    text: 'Grit (This unit gets +1/+0 for each damage on it.)',
    printings: [
        { set: 'LOF', number: 232 },
    ],
});
