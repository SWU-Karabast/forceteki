// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ef4b8c33b85bd5b0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5923525862',
    title: 'Imperial Venator',
    translatedTitles: { de: 'Imperialer Venator', es: 'Venador imperial', fr: 'Venator Impérial', it: 'Venator Imperiale' },
    type: 'unit',
    cost: 7,
    power: 7,
    hp: 6,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: ['grit', 'sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nGrit (This unit gets +1/+0 for each damage on it.)',
    printings: [
        { set: 'HMW', number: 69 },
    ],
});
