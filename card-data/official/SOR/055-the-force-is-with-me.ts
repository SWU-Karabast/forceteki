// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d99045e239195fb3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7861932582',
    title: 'The Force Is With Me',
    translatedTitles: { de: 'Die Macht ist mit mir', es: 'La Fuerza está conmigo', fr: 'La Force Est Avec Moi', it: 'La Forza È Con Me' },
    type: 'event',
    cost: 4,
    aspects: ['heroism', 'vigilance'],
    traits: ['force'],
    keywords: [],
    text: 'Choose a friendly unit and give 2 Experience tokens to it. If you control a FORCE unit, also give a Shield token to the chosen unit. You may attack with the chosen unit.',
    printings: [
        { set: 'SOR', number: 55 },
    ],
});
