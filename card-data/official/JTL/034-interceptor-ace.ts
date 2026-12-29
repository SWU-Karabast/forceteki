// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a2b3fedaa071c3a4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3878744555',
    title: 'Interceptor Ace',
    translatedTitles: { de: 'Abfangjäger-Fliegerass', es: 'As de interceptor', fr: 'As de l\'Interception', it: 'Asso degli Intercettori' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'pilot'],
    keywords: ['grit', 'piloting'],
    text: 'Grit (This unit gets +1/+0 for each damage on it.)',
    pilotText: 'Piloting [3 resources Vigilance Villainy] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)\nAttached unit gains Grit.',
    printings: [
        { set: 'JTL', number: 34 },
    ],
});
