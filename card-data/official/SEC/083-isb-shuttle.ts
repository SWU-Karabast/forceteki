// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 836187602b2c8791
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7227136692',
    title: 'ISB Shuttle',
    translatedTitles: { de: 'ISB-Shuttle', es: 'Lanzadera de la OSI', fr: 'Navette du BSI', it: 'Navetta dell\'ISB' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 2,
    arena: 'space',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'transport', 'vehicle'],
    keywords: [],
    text: 'When Played: If a friendly unit was defeated this phase, create a Spy token.',
    printings: [
        { set: 'SEC', number: 83 },
    ],
});
