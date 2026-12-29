// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5bd031b14b1bd00e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0235116526',
    title: 'Fleet Interdictor',
    translatedTitles: { de: 'Interdictor der Flotte', es: 'Interdictor de la flota', fr: 'Interdictor de la Flotte', it: 'Interdittore di Flotta' },
    type: 'unit',
    cost: 7,
    power: 6,
    hp: 6,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nWhen Defeated: You may defeat a space unit that costs 3 or less.',
    printings: [
        { set: 'JTL', number: 40 },
    ],
});
