// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1ffcc045b7c5bb14
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3584805138',
    title: 'Scouting Headhunter',
    translatedTitles: { de: 'Kopfjäger-Aufklärer', es: 'Cazacabezas de avanzada', fr: 'Chasseur de Têtes en Repérage', it: 'Headhunter Esploratore' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 1,
    arena: 'space',
    aspects: ['command'],
    traits: ['fighter', 'fringe', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'JTL', number: 110 },
    ],
});
