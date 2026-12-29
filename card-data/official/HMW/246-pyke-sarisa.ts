// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1dd0275207499daf
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5836421084',
    title: 'Pyke Sarisa',
    translatedTitles: { de: 'Sarisa-Kanonenboot der Pykes', es: 'Cañonera Sarisa de los Pyke', fr: 'Sarisa Pyke', it: 'Sarisa dei Pyke' },
    type: 'unit',
    cost: 4,
    power: 4,
    hp: 3,
    arena: 'space',
    aspects: ['villainy'],
    traits: ['transport', 'underworld', 'vehicle'],
    keywords: ['sentinel'],
    text: 'When Played: Give a unit Sentinel for this phase. (Enemy units in its arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'HMW', number: 246 },
    ],
});
