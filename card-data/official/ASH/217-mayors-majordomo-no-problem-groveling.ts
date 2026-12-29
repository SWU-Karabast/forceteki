// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 351e1f3937946aea
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6565211534',
    title: 'Mayor\'s Majordomo',
    subtitle: 'No Problem Groveling',
    translatedTitles: { de: 'Majordomus des Bürgermeisters', es: 'Mayordomo del alcalde', fr: 'Majordome du Maire', it: 'Maggiordomo del Sindaco' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 1,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['official'],
    keywords: [],
    text: 'Action [Exhaust, discard a card from your hand]: Exhaust a unit.',
    printings: [
        { set: 'ASH', number: 217 },
    ],
});
