// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ca35fbd470aea06f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2758597010',
    title: 'Maximum Firepower',
    translatedTitles: { de: 'Maximale Feuerkraft', es: 'Fuego al máximo', fr: 'Puissance de Feu Maximale', it: 'Massima Potenza di Fuoco' },
    type: 'event',
    cost: 4,
    aspects: ['villainy'],
    traits: ['imperial', 'tactic'],
    keywords: [],
    text: 'A friendly IMPERIAL unit deals damage equal to its power to a unit.\nThen, another friendly IMPERIAL unit deals damage equal to its power to the same unit.',
    printings: [
        { set: 'SOR', number: 234 },
    ],
});
